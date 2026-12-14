const assert = require('node:assert/strict');
const test = require('node:test');
const {RTCPeerConnection} = require('werift');

async function negotiateDataChannel() {
    const loopback = {
        bundlePolicy: 'max-bundle',
        iceServers: [],
        iceUseDefaultStunServer: false,
        iceInterfaceAddresses: {udp4: '127.0.0.1'},
        iceUseIpv6: false
    };
    const offerer = new RTCPeerConnection(loopback);
    const answerer = new RTCPeerConnection(loopback);
    const candidateForwarding = [];
    offerer.onIceCandidate.subscribe(candidate => {
        candidateForwarding.push(answerer.addIceCandidate(candidate ?? null));
    });
    answerer.onIceCandidate.subscribe(candidate => {
        candidateForwarding.push(offerer.addIceCandidate(candidate ?? null));
    });
    const channel = offerer.createDataChannel('lifecycle');
    const remoteChannelPromise = answerer.onDataChannel.asPromise(10_000);
    const offererConnected = offerer.connectionStateChange.watch(state => state === 'connected', 10_000);
    const answererConnected = answerer.connectionStateChange.watch(state => state === 'connected', 10_000);
    const channelOpen = channel.stateChanged.watch(state => state === 'open', 10_000);

    try {
        await offerer.setLocalDescription(await offerer.createOffer());
        await answerer.setRemoteDescription(offerer.localDescription);
        await answerer.setLocalDescription(await answerer.createAnswer());
        await offerer.setRemoteDescription(answerer.localDescription);
        await Promise.all(candidateForwarding);

        const [[remoteChannel]] = await Promise.all([remoteChannelPromise, offererConnected,
            answererConnected, channelOpen]);
        assert.equal(offerer.connectionState, 'connected');
        assert.equal(answerer.connectionState, 'connected');
        assert.equal(channel.readyState, 'open');
        assert.equal(remoteChannel.readyState, 'open');

        const message = remoteChannel.onMessage.asPromise(5_000);
        channel.send('lifecycle-ok');
        assert.deepEqual(await message, ['lifecycle-ok']);
    } finally {
        const offererClosed = offerer.connectionState === 'closed'
            ? Promise.resolve() : offerer.connectionStateChange.watch(state => state === 'closed', 5_000);
        const answererClosed = answerer.connectionState === 'closed'
            ? Promise.resolve() : answerer.connectionStateChange.watch(state => state === 'closed', 5_000);
        await Promise.all([offerer.close(), answerer.close(), offererClosed, answererClosed]);
        assert.equal(offerer.connectionState, 'closed');
        assert.equal(answerer.connectionState, 'closed');
        assert.equal(channel.readyState, 'closed');
    }
}

test('werift negotiates, exchanges data, and tears down repeatedly', {timeout: 30_000}, async t => {
    for (let cycle = 0; cycle < 2; cycle++) {
        await t.test(`lifecycle ${cycle + 1}`, negotiateDataChannel);
    }
});
