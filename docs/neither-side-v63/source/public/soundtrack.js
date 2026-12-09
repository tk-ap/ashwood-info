'use strict';
(() => {
  const q = id => document.getElementById(id);
  const corner=q('corner-turntable'), panel=q('soundtrack-panel');
  const fallback=q('soundtrack-fallback'), mount=q('soundtrack-embed'), note=q('soundtrack-note');
  const source=q('soundtrack-source'), play=q('soundtrack-play'), previous=q('soundtrack-prev'), next=q('soundtrack-next');
  const bannerPause=q('soundtrack-quick-pause'), table=document.querySelector('.nook-table');
  const titles=['HLF','havingmyway','LIES','sorryma','withoutyou'];
  const slugs=['hlf-prod-bapop','havingmyway-prod-zem','lies-prod-peril','sorryma-prod-gaxillic','withoutyou-prod-gaxillic'];
  let widget, frame, ready=false, playing=false, starting=false, track=0, watchdog, playRetry, playWatchdog;
  function setPlayback(value) {
    clearTimeout(playRetry);
    clearTimeout(playWatchdog);
    starting=false;
    play.removeAttribute('aria-busy');
    playing=value;
    table.classList.toggle('is-playing',value);
    play.textContent=value ? 'pause record' : 'play record';
    bannerPause.hidden=!value || !panel.hidden;
  }
  function updateTrack() {
    note.textContent=(track+1)+' / '+titles.length+' · '+titles[track];
    source.href='https://soundcloud.com/tk-ap/'+slugs[track];
    previous.disabled=!ready || track===0;
    next.disabled=!ready || track===titles.length-1;
  }
  function syncTrack() {
    widget.getCurrentSoundIndex(index => {
      if (Number.isInteger(index) && index>=0 && index<titles.length) {
        track=index;
        updateTrack();
      }
    });
  }
  function unavailable() {
    if (ready) return;
    note.textContent='Use the SoundCloud controls below to play the record.';
    fallback.open=true;
  }
  function prepare() {
    if (frame) return;
    frame=document.createElement('iframe');
    frame.title='demoDanceR by t.kap on SoundCloud';
    frame.allow='autoplay; encrypted-media';
    frame.referrerPolicy='no-referrer';
    const url=new URL('https://w.soundcloud.com/player/');
    url.search=new URLSearchParams({url:'https://api.soundcloud.com/playlists/2340569241',auto_play:'false',visual:'false',show_user:'true'});
    frame.src=url.href;
    mount.append(frame);
    note.textContent='Getting the record ready…';
    const script=document.createElement('script');
    script.src='https://w.soundcloud.com/player/api.js';
    script.referrerPolicy='no-referrer';
    script.async=true;
    watchdog=setTimeout(unavailable,8000);
    script.onerror=unavailable;
    script.onload=()=>{
      if (!window.SC?.Widget) return unavailable();
      const events=window.SC.Widget.Events;
      widget=window.SC.Widget(frame);
      widget.bind(events.READY,()=>{
        ready=true;
        clearTimeout(watchdog);
        play.disabled=false;
        updateTrack();
      });
      widget.bind(events.PLAY,()=>{setPlayback(true);syncTrack();});
      widget.bind(events.PAUSE,()=>{if (!starting) {setPlayback(false);syncTrack();}});
      widget.bind(events.FINISH,()=>{setPlayback(false);});
      if(events.ERROR) widget.bind(events.ERROR,()=>{
        note.textContent='If playback is unavailable here, open the track on SoundCloud.';
        fallback.open=true;
      });
    };
    document.head.append(script);
  }
  function anchorPanel() {
    const stage = q('stage').getBoundingClientRect();
    const deck = document.querySelector('.nook-deck').getBoundingClientRect();
    const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
    const x = clamp((deck.left + deck.right) / 2 - stage.left,16,stage.width-16);
    const y = clamp(deck.top - stage.top,32,stage.height-16);
    const width = panel.offsetWidth, height = panel.offsetHeight;
    const left = clamp(x - width/2,12,stage.width-width-12);
    const top = clamp(y - height - 12,12,stage.height-height-12);
    panel.style.setProperty('--console-x',left+'px');
    panel.style.setProperty('--console-y',top+'px');
    panel.style.setProperty('--record-x',(x-left)+'px');
    panel.style.setProperty('--record-y',(y-top)+'px');
  }
  const consoleResize = new ResizeObserver(() => { if (!panel.hidden) anchorPanel(); });
  consoleResize.observe(q('stage'));
  consoleResize.observe(panel);
  function seated(value) {
    panel.hidden=!value;
    if (value) anchorPanel();
    corner.setAttribute('aria-expanded',String(value));
    bannerPause.hidden=!playing || value;
  }
  play.onclick=()=>{
    if (!ready) return;
    if (playing || starting) {
      setPlayback(false);
      widget.pause();
      updateTrack();
      return;
    }
    starting=true;
    play.textContent='cancel playback';
    play.setAttribute('aria-busy','true');
    note.textContent='Starting the record…';
    playRetry=setTimeout(()=>{ if (starting) widget.play(); },550);
    playWatchdog=setTimeout(()=>{
      if (!starting) return;
      setPlayback(false);
      note.textContent='Tap play in the SoundCloud player below to allow audio.';
      fallback.open=true;
    },1900);
    widget.play();
  };
  bannerPause.onclick=()=>{if(ready) widget.pause();};
  previous.onclick=()=>{if(ready && track>0) {track--;widget.skip(track);updateTrack();}};
  next.onclick=()=>{if(ready && track<titles.length-1) {track++;widget.skip(track);updateTrack();}};
  window.gallerySoundtrack=Object.freeze({prepare,seated});
})();
