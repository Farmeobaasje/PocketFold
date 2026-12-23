  // 10.10: houd de PSP-lus op de 60 Hz-cadans van de PSP, ook op 90/120 Hz-schermen.
  // Zo krijgt elke emulatorstap een gelijke tijd en schommelt het beeld minder.
  {
    const raf = window.requestAnimationFrame.bind(window);
    let last = 0;
    window.requestAnimationFrame = (cb) => raf(function tick(t) {
      if (t !== last && t - last < 14.5) return raf(tick);
      last = t;
      cb(t);
    });
  }
