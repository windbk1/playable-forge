Playable.onReady(() => {
  document.getElementById('cta').onclick = () => Playable.cta();
  Playable.gameEnd(); // nothing to play here, so the ad is at its end card from the start
});
