let audioCtx, source, gainNode, limiter;
let isAudioEngineInitialized = false;
let isBoostEnabled = true;

// 1. オーディオエンジン初期化
function initAudioEngine() {
    if (isAudioEngineInitialized) return;

    const video = document.querySelector('video');
    if (!video) return;

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
    source = audioCtx.createMediaElementSource(video);

    gainNode = audioCtx.createGain();
    gainNode.gain.value = 1.0;

    limiter = audioCtx.createDynamicsCompressor();
    limiter.threshold.value = -0.5;
    limiter.knee.value = 0.0;
    limiter.ratio.value = 20.0;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.1;

    source.connect(gainNode);
    gainNode.connect(limiter);
    limiter.connect(audioCtx.destination);

    isAudioEngineInitialized = true;
}

// 2. UI作成
function createUI() {
    const rightControls = document.querySelector('.ytp-right-controls');
    if (!rightControls || document.getElementById('boost-toggle-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'boost-toggle-btn';
    
    Object.assign(btn.style, {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 'auto',
        padding: '8px 16px',
        margin: '0 5px',
        fontSize: '14px',
        fontWeight: 'bold',
        color: '#ff0000',
        cursor: 'pointer',
        border: 'none',
        background: 'transparent',
        borderRadius: '20px',
        transition: 'background 0.1s, color 0.1s, opacity 0.1s',
        position: 'relative',
        top: '2px'
    });

    btn.innerText = "Boost ✊";
    btn.title = "Audio Boost: Enable/Disable"; 

    // ホバー
    btn.onmouseenter = () => {
        btn.style.background = 'rgba(255, 255, 255, 0.15)';
    };
    btn.onmouseleave = () => {
        btn.style.background = 'transparent';
    };

    // クリックイベント
    btn.onclick = () => {
        isBoostEnabled = !isBoostEnabled;
        
        if (isBoostEnabled) {
            btn.innerText = "Boost ✊";
            btn.style.color = '#DC143C';
            btn.style.opacity = '1';
        } else {
            btn.innerText = "Off 💤";
            btn.style.color = '#ffffff';
            btn.style.opacity = '0.7';
            
            if (gainNode) {
                gainNode.gain.setTargetAtTime(1.0, audioCtx.currentTime, 0.2);
            }
        }
    };

    rightControls.prepend(btn);
}

// 3. ゲイン計算
function updateGain() {
    if (!isBoostEnabled) return;

    const player = document.getElementById('movie_player');
    if (!player || !player.getStatsForNerds) return;

    const stats = player.getStatsForNerds();
    const volumeStr = stats.volume;

    if (!volumeStr) return;

    const match = volumeStr.match(/(\d+)% \/ (\d+)%/);
    if (match && match[1] && match[2]) {
        const userVolume = parseInt(match[1], 10);
        const normalizedVolume = parseInt(match[2], 10);

        if (normalizedVolume === 0) return;

        if (userVolume > normalizedVolume) {
            let targetGain = userVolume / normalizedVolume;
            if (targetGain > 5.0) targetGain = 5.0;

            if (gainNode && Math.abs(gainNode.gain.value - targetGain) > 0.1) {
                gainNode.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.5);
            }
        } else {
            if (gainNode) gainNode.gain.setTargetAtTime(1.0, audioCtx.currentTime, 0.5);
        }
    }
}

// 4. 監視ループ
setInterval(() => {
    if (!isAudioEngineInitialized) {
        try { initAudioEngine(); } catch (e) {}
    } else {
        updateGain();
    }
    
    // UIが消えてたら再設置
    createUI();
}, 1000);