"""Official YouTube API full import; official Atom feed without a key. No page scraping."""
import datetime as dt
import json
import os
import pathlib
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONFIG = json.loads((ROOT / 'content/site.json').read_text())
TARGET = ROOT / 'content/videos.json'
NOW = dt.datetime.now(dt.timezone.utc)

def get(url):
    with urllib.request.urlopen(url, timeout=25) as response:
        return response.read()

def api(resource, **params):
    params['key'] = os.environ['YOUTUBE_API_KEY']
    return json.loads(get('https://www.googleapis.com/youtube/v3/' + resource + '?' + urllib.parse.urlencode(params)))

def normalize(item):
    snippet = item['snippet']
    return dict(id=item['id'], slug=item['id'], title=snippet['title'], description=snippet.get('description', ''),
                publishedAt=snippet['publishedAt'], thumbnail=(snippet['thumbnails'].get('high') or snippet['thumbnails']['default'])['url'],
                duration=item['contentDetails'].get('duration'), views=int(item.get('statistics', {}).get('viewCount', 0)),
                format='unknown', embeddable=item['status'].get('embeddable', False))

def from_api():
    channel = api('channels', part='contentDetails', id=CONFIG['youtubeChannelId'])['items'][0]
    playlist = channel['contentDetails']['relatedPlaylists']['uploads']
    ids, token = [], None
    while True:
        params = dict(part='contentDetails', playlistId=playlist, maxResults=50)
        if token: params['pageToken'] = token
        page = api('playlistItems', **params)
        ids.extend(item['contentDetails']['videoId'] for item in page.get('items', []))
        token = page.get('nextPageToken')
        if not token: break
    result = []
    for start in range(0, len(ids), 50):
        batch = api('videos', part='snippet,contentDetails,statistics,status', id=','.join(ids[start:start + 50]))
        result.extend(normalize(item) for item in batch.get('items', []) if item.get('status', {}).get('privacyStatus') == 'public' and not item.get('contentDetails', {}).get('regionRestriction'))
    return result

def from_feed():
    ns = {'a': 'http://www.w3.org/2005/Atom', 'y': 'http://www.youtube.com/xml/schemas/2015', 'm': 'http://search.yahoo.com/mrss/'}
    root = ET.fromstring(get('https://www.youtube.com/feeds/videos.xml?channel_id=' + CONFIG['youtubeChannelId']))
    result = []
    for entry in root.findall('a:entry', ns):
        video_id = entry.findtext('y:videoId', namespaces=ns)
        stats = entry.find('.//m:statistics', ns)
        link = entry.find('a:link', ns).get('href')
        result.append(dict(id=video_id, slug=video_id, title=entry.findtext('a:title', namespaces=ns),
                           description=entry.findtext('.//m:description', default='', namespaces=ns),
                           publishedAt=entry.findtext('a:published', namespaces=ns),
                           thumbnail=entry.find('.//m:thumbnail', ns).get('url'),
                           views=int(stats.get('views')) if stats is not None else None,
                           format='shorts' if '/shorts/' in link else 'unknown', embeddable=None))
    return result

def sync():
    # A configured API error must keep the complete last-known catalog, not replace it with a partial feed.
    full = bool(os.environ.get('YOUTUBE_API_KEY'))
    videos = from_api() if full else from_feed()
    old = json.loads(TARGET.read_text()) if TARGET.exists() else {'videos': []}
    known_formats = {item['id']: item.get('format', 'unknown') for item in old['videos']}
    for item in videos:
        if item['format'] == 'unknown': item['format'] = known_formats.get(item['id'], 'unknown')
        item['refreshedAt'] = NOW.isoformat()
        override = CONFIG.get('videoOverrides', {}).get(item['id'], {})
        item['format'] = override.get('format', item['format'])
        if override.get('hidden'): item['hidden'] = True
    videos = list({item['id']: item for item in videos if not item.get('hidden')}.values())
    if not videos: raise ValueError('Empty import; preserving last-known catalog')
    payload = dict(source='YouTube Data API v3' if full else 'YouTube official Atom feed', fullCatalog=full,
                   updatedAt=NOW.isoformat(), videos=sorted(videos, key=lambda item: item['publishedAt'], reverse=True))
    temp = TARGET.with_suffix('.tmp')
    temp.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + '\n')
    temp.replace(TARGET)
    print('Synced %s public videos using %s.' % (len(videos), payload['source']))

if __name__ == '__main__':
    try: sync()
    except Exception:
        # Never print request URLs: Data API URLs contain the secret key.
        print('YouTube sync unavailable; retaining the last-known catalog within its 30-day freshness limit.', file=sys.stderr)
        if not TARGET.exists():
            TARGET.write_text(json.dumps(dict(source='unavailable', videos=[], updatedAt=None)))
