import importlib.util,json,pathlib,tempfile,unittest
from unittest.mock import patch
root=pathlib.Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('youtube_sync',root/'scripts/sync-youtube.py')
sync=importlib.util.module_from_spec(spec);spec.loader.exec_module(sync)
class YouTubeSyncTests(unittest.TestCase):
    def test_full_import_pages_and_excludes_private_deleted_and_region_restrictions(self):
        calls=[]
        def api(resource,**params):
            calls.append((resource,params))
            if resource=='channels':return {'items':[{'contentDetails':{'relatedPlaylists':{'uploads':'uploads-id'}}}]}
            if resource=='playlistItems':return {'items':[{'contentDetails':{'videoId':'b'}}]}if params.get('pageToken')else {'items':[{'contentDetails':{'videoId':'a'}}],'nextPageToken':'next'}
            def item(id,status='public',embed=True,region=False):return {'id':id,'snippet':{'title':id,'publishedAt':'2026-01-01T00:00:00Z','thumbnails':{'default':{'url':'https://i.ytimg.com/x.jpg'}}},'contentDetails':{'duration':'PT2M',**({'regionRestriction':{'blocked':['US']}}if region else {})},'status':{'privacyStatus':status,'embeddable':embed},'statistics':{'viewCount':'10'}}
            return {'items':[item('a',embed=False),item('private','private'),item('restricted',region=True)]}
        with patch.object(sync,'api',api):result=sync.from_api()
        self.assertEqual([v['id']for v in result],['a']);self.assertFalse(result[0]['embeddable']);self.assertEqual(result[0]['format'],'unknown');self.assertEqual(len([c for c in calls if c[0]=='playlistItems']),2)
    def test_feed_classifies_only_official_shorts_urls(self):
        xml=b'''<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/"><entry><yt:videoId>abcdefghijk</yt:videoId><title>Real title</title><link href="https://www.youtube.com/shorts/abcdefghijk"/><published>2026-01-01T00:00:00Z</published><media:group><media:thumbnail url="https://i.ytimg.com/x.jpg"/><media:community><media:statistics views="12"/></media:community></media:group></entry></feed>'''
        with patch.object(sync,'get',return_value=xml):result=sync.from_feed()
        self.assertEqual(result[0]['format'],'shorts');self.assertEqual(result[0]['views'],12)
    def test_deduplicates_ids_and_retains_classification(self):
        with tempfile.TemporaryDirectory()as tmp:
            target=pathlib.Path(tmp)/'videos.json';target.write_text(json.dumps({'videos':[{'id':'abcdefghijk','format':'shorts'}]}))
            item={'id':'abcdefghijk','format':'unknown','publishedAt':'2026-01-01T00:00:00Z'}
            with patch.object(sync,'TARGET',target),patch.object(sync,'from_feed',return_value=[item.copy(),item.copy()]),patch.dict(sync.os.environ,{},clear=True):sync.sync()
            result=json.loads(target.read_text());self.assertEqual(len(result['videos']),1);self.assertEqual(result['videos'][0]['format'],'shorts')
    def test_failed_full_import_does_not_overwrite_catalog(self):
        with tempfile.TemporaryDirectory()as tmp:
            target=pathlib.Path(tmp)/'videos.json';original='{"videos":[]}';target.write_text(original)
            with patch.object(sync,'TARGET',target),patch.object(sync,'from_api',side_effect=RuntimeError('quota')),patch.dict(sync.os.environ,{'YOUTUBE_API_KEY':'test-only'}):
                with self.assertRaises(RuntimeError):sync.sync()
            self.assertEqual(target.read_text(),original)
if __name__=='__main__':unittest.main()
