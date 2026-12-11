export function drawPixelScene(hero) {
  const canvas=document.createElement("canvas");
  canvas.className="pixel-landscape";
  canvas.setAttribute("aria-hidden","true");
  canvas.width=480;canvas.height=120;
  hero.prepend(canvas);
  const c=canvas.getContext("2d");
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  rect(0,0,480,120,"#244b3c");
  rect(200,0,280,120,"#315b49");
  rect(294,0,186,120,"#426e55");
  rect(407,14,20,20,"#e9d39a");rect(403,18,28,12,"#e9d39a");
  for(let i=0;i<7;i++){
    const x=220+i*44,top=38+(i%3)*13;
    for(let step=0;step<8;step++)rect(x-step*5,top+step*5,10+step*10,5,"#78916a");
  }
  for(let i=0;i<12;i++){
    const x=194+i*26,y=58+(i%4)*5;
    rect(x+6,y+16,4,36,"#263d2e");
    for(let tier=0;tier<3;tier++)for(let step=0;step<4;step++)rect(x+6-step*3,y+tier*9+step*4,4+step*6,4,i%2?"#345c3c":"#294e36");
  }
  rect(0,104,480,16,"#233e2e");
  rect(260,108,220,12,"#547342");
  for(let i=0;i<22;i++)rect(270+i*10,105+(i%3)*5,3,3,"#92a56a");
  // A stepped trail leads toward the campsite.
  for(let i=0;i<8;i++)rect(310+i*10,116-i*2,26,3,"#bdab77");
  for(let i=0;i<7;i++)rect(387-i*3,78+i*4,6+i*6,4,"#d9a858");
  rect(384,94,12,12,"#604b30");rect(379,106,27,3,"#192f26");
  // Two hikers share the same trail.
  for(const [x,shirt] of [[339,"#e1b365"],[359,"#b5cfa5"]]){
    rect(x+2,91,7,7,"#e6c797");rect(x,90,10,3,"#263329");
    rect(x,98,10,10,shirt);rect(x-3,99,4,8,"#704f35");
    rect(x+1,108,3,7,"#1b3028");rect(x+7,108,3,7,"#1b3028");
  }
}
