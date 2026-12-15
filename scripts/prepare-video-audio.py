"""Create browser-compatible WebM copies, preserving the original uploads.

Requires PyAV (pip install av). Run from the repository root.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / '.local-check/media-tools'))
import av

root = Path(__file__).resolve().parents[1] / 'backend/uploads'

def frames_from(container, streams):
    skipped = 0
    for packet in container.demux(streams):
        try:
            yield from packet.decode()
        except av.error.InvalidDataError:
            skipped += 1
    if skipped:
        print(f'Skipped {skipped} damaged packets', flush=True)

for source in root.glob('*.mp4'):
    target = source.with_suffix('.compat.webm')
    if target.exists():
        continue
    temporary = source.with_suffix('.pending.webm')
    print(f'Converting {source.name}', flush=True)
    try:
        with av.open(str(source)) as incoming, av.open(str(temporary), 'w', format='webm') as outgoing:
            expected_duration = incoming.duration / av.time_base if incoming.duration else None
            video = incoming.streams.video[0]
            audio = incoming.streams.audio[0] if incoming.streams.audio else None
            width = min(video.width, 960) // 2 * 2
            height = round(video.height * width / video.width / 2) * 2
            encoded_video = outgoing.add_stream('libvpx', rate=video.average_rate or 30)
            encoded_video.width, encoded_video.height = width, height
            encoded_video.pix_fmt = 'yuv420p'
            encoded_video.bit_rate = 1_500_000
            encoded_video.options = {'deadline': 'realtime', 'cpu-used': '8'}
            encoded_video.thread_count = 4
            encoded_audio = outgoing.add_stream('libopus', rate=48000) if audio else None
            if encoded_audio:
                encoded_audio.layout = 'stereo'
                encoded_audio.bit_rate = 128000
            resampler = av.AudioResampler(format='s16', layout='stereo', rate=48000)
            for frame in frames_from(incoming, [video, audio] if audio else [video]):
                if isinstance(frame, av.VideoFrame):
                    for packet in encoded_video.encode(frame.reformat(width, height, format='yuv420p')):
                        outgoing.mux(packet)
                elif encoded_audio:
                    for resampled in resampler.resample(frame):
                        for packet in encoded_audio.encode(resampled):
                            outgoing.mux(packet)
            for packet in encoded_video.encode():
                outgoing.mux(packet)
            if encoded_audio:
                for frame in resampler.resample(None):
                    for packet in encoded_audio.encode(frame):
                        outgoing.mux(packet)
                for packet in encoded_audio.encode():
                    outgoing.mux(packet)
        with av.open(str(temporary)) as check:
            actual_duration = check.duration / av.time_base if check.duration else 0
        if expected_duration and actual_duration < expected_duration - 1:
            print(f'Incomplete source: expected {expected_duration:.1f}s, recovered {actual_duration:.1f}s; keeping original only', flush=True)
            temporary.unlink(missing_ok=True)
            continue
        temporary.rename(target)
        print(f'Ready: {target.name}', flush=True)
    except Exception:
        temporary.unlink(missing_ok=True)
        raise
