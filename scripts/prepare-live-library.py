"""Rebuild licensed winter clips from verified local originals; no device access."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('originals', type=Path)
    parser.add_argument('--ffmpeg', required=True, type=Path)
    parser.add_argument('--clip', help='Rebuild one catalogue ID only')
    args = parser.parse_args()
    clips = json.loads((ROOT / 'app/assets/live/SOURCES.json').read_text(encoding='utf-8'))['assets']
    if args.clip:
        clips = [clip for clip in clips if clip['id'] == args.clip]
        if not clips:
            parser.error('Unknown clip ID')
    output = ROOT / '.local/materials/live-library'
    output.mkdir(parents=True, exist_ok=True)

    def run(*params):
        result = subprocess.run([str(args.ffmpeg), '-hide_banner', '-nostdin', '-y', *map(str, params)],
                                capture_output=True, text=True, timeout=240)
        if result.returncode:
            raise RuntimeError(result.stderr[-4000:])

    results = []
    for clip in clips:
        key = clip['id']
        candidates = [p for p in args.originals.glob(key + '-original.*') if p.suffix in ('.webm', '.mp4')]
        if len(candidates) != 1:
            raise RuntimeError('Provide one original MP4 or WebM for ' + key)
        original = candidates[0]
        if hashlib.sha256(original.read_bytes()).hexdigest() != clip['originalSha256']:
            raise RuntimeError('Original checksum mismatch: ' + key)
        duration, fade = round(clip['duration'] + .7, 2), .7
        if 'width' in clip:
            width, height = clip['width'], clip['height']
            scale = f'scale={width}:{height}:force_original_aspect_ratio=increase,crop={width}:{height}'
        else:
            scale = 'scale=1280:720' if key in ['campfire', 'logfire'] else 'scale=1920:1080'
        graph = (f'[0:v]trim=start={clip.get("start", 0)}:duration={duration},setpts=PTS-STARTPTS,fps=30,{scale},setsar=1,format=yuv420p,split[a][b];'
                 f'[a]trim=start={fade},setpts=PTS-STARTPTS[tail];'
                 f'[b]trim=duration={fade},setpts=PTS-STARTPTS[head];'
                 f'[tail][head]xfade=transition=fade:duration={fade}:offset={duration-2*fade:.3f},format=yuv420p[v]')
        video = output / (key + '.mp4')
        run('-i', original, '-filter_complex_threads', '2', '-filter_complex', graph, '-map', '[v]',
            '-an', '-c:v', 'libx264', '-profile:v', 'main', '-level', '4.1', '-crf', '20',
            '-preset', 'medium', '-maxrate', '6M', '-bufsize', '12M', '-threads', '4',
            '-g', '60', '-movflags', '+faststart', video)
        run('-ss', clip.get('posterTime', 0), '-i', video, '-frames:v', '1', '-q:v', '2', output / (key + '.jpg'))
        run('-i', output / (key + '.jpg'), '-vf', 'scale=160:90', '-frames:v', '1', '-q:v', '3', output / (key + '-thumb.jpg'))
        results.append({'id': key, 'bytes': video.stat().st_size,
                        'sha256': hashlib.sha256(video.read_bytes()).hexdigest()})
        print('Prepared ' + key, flush=True)
    (output / 'generated.json').write_text(json.dumps(results, indent=2) + '\n', encoding='utf-8')
    print('Staged clips and stills in ' + str(output) + '; review before copying into app/.')


if __name__ == '__main__':
    main()
