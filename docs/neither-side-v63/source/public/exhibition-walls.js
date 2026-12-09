'use strict';
{
  const bio='TK Ashwood is a multidisciplinary artist whose practice spans visual art, poetry, music, and modeling. In Neither Side, paint, collage, and handwriting invite the viewer to change where they stand and see what changes with them.';
  const canvases = [
    {title:'Love Is Not Poison',src:'art/canvas/love-is-not-poison.webp',x:-248},
    {title:'Yellow Totem Face',src:'art/canvas/yellow-totem-face.webp',x:-25},
    {title:'Untitled canvas',src:'art/canvas/untitled-trust.webp',x:116,width:108},
    {title:'Green-and-yellow canvas',src:'art/canvas/green-yellow-canvas.webp',x:540,width:172}
  ];
  world.append($('exhibition-wall-content').content.cloneNode(true));
  $('about-wall-copy').textContent=bio;
  $('statement-wall-copy').textContent=artistStatementCopy[0];
  $('exhibition-wall-reading').addEventListener('click',()=>{
    const heading=text=>{const el=document.createElement('h3');el.textContent=text;return el;};
    open('About TK Ashwood',paragraph(bio),heading('Artist statement'),...artistStatementCopy.map(paragraph),
      paragraph('This site counts button taps in aggregate. It doesn’t save your identity or the contents of any messages.'));
  });
  const checklist=$('exhibition-wall-checklist');
  const column=()=>{const el=document.createElement('div');checklist.append(el);return el;};
  function listGroup(target,label,titles){
    const heading=document.createElement('h3');
    heading.textContent=label;
    const list=document.createElement('ul');
    for(const title of titles){
      const row=document.createElement('li');row.textContent=title;list.append(row);
    }
    target.append(heading,list);
  }
  const first=column(), second=column();
  listGroup(first,'Suspended originals',works.map(sideLabel));
  listGroup(first,'Wall canvases',canvases.map(work=>work.title));
  const paperTitle='Green-and-red portrait';
  listGroup(first,'Wall work on paper',[paperTitle]);
  listGroup(second,'Sketchbook',sketches.map(sideLabel));
  listGroup(second,'In Progress',[...$('studio-world').querySelectorAll('.exhibit')].map(work=>
    [...work.querySelectorAll('img')].map(image=>image.alt).join(' / ')));
  const backWallWorks=[
    ...canvases,
    {title:paperTitle,src:'art/wall/green-red-portrait.webp',x:750,width:51,medium:'9 × 12 in · Mixed media on paper'}
  ];
  for(const {title,src,x,width,medium} of backWallWorks){
    const image=new Image();
    image.src=src;image.alt=title;image.draggable=false;image.decoding='async';
    const mount=button('View '+title,()=>open(title,image.cloneNode(),...(medium?[paragraph(medium)]:[])));
    mount.replaceChildren(image);
    mount.className=medium?'exhibition-wall-art wall-paper-art':'exhibition-wall-art';
    mount.style.setProperty('--canvas-x',x+'px');
    if(width)mount.style.width=width+'px';
    mount.setAttribute('aria-label','View '+title);
    $('wall-canvases').append(mount);
  }
}
