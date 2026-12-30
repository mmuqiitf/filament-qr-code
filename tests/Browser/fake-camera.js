/**
 * Init script: replaces the camera with a canvas stream that paints a QR code.
 * `size` sets the painted code's edge in pixels (the frame is 640x480).
 * `capabilities` is reported by the track so torch / zoom UI can be exercised.
 */
export function installFakeCamera({ svg, capabilities = {}, size = 180 }) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const context = canvas.getContext('2d');
    const image = new Image();
    image.src = 'data:image/svg+xml;base64,' + btoa(svg);

    const paint = () => {
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        if (image.complete) context.drawImage(image, (canvas.width - size) / 2, (canvas.height - size) / 2, size, size);
        requestAnimationFrame(paint);
    };
    paint();

    window.__fakeCameraConstraints = [];

    const fakeStream = () => {
        const stream = canvas.captureStream(15);
        for (const track of stream.getVideoTracks()) {
            track.getCapabilities = () => ({ ...capabilities });
            track.getSettings = () => ({ width: 640, height: 480, deviceId: 'fake-camera' });
            track.applyConstraints = async (constraints) => {
                window.__fakeCameraConstraints.push(constraints);
            };
        }

        return stream;
    };

    const media = navigator.mediaDevices ?? {};
    const getUserMedia = async () => fakeStream();
    const enumerateDevices = async () => [
        { kind: 'videoinput', deviceId: 'fake-camera', label: 'Fake back camera', groupId: 'fake' },
    ];

    if (!navigator.mediaDevices) {
        Object.defineProperty(navigator, 'mediaDevices', {
            configurable: true,
            value: media,
        });
    }

    try {
        media.getUserMedia = getUserMedia;
        media.enumerateDevices = enumerateDevices;
    } catch {
        Object.defineProperty(media, 'getUserMedia', { configurable: true, value: getUserMedia });
        Object.defineProperty(media, 'enumerateDevices', { configurable: true, value: enumerateDevices });
    }
}
