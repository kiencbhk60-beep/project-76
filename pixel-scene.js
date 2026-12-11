export function drawPixelScene(hero) {
  const canvas=document.createElement("canvas");
  canvas.className="pixel-landscape";
  canvas.setAttribute("aria-hidden","true");
  canvas.width=480;canvas.height=120;
  hero.prepend(canvas);
  const c=canvas.getContext("2d");
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  rect(0,0,480,120,"#143a61");
  rect(200,0,280,120,"#1e4b78");
  rect(294,0,186,120,"#2d5d8d");
  rect(407,14,20,20,"#e3effa");rect(403,18,28,12,"#e3effa");
  for(let i=0;i<28;i++)rect(204+(i*47)%273,7+(i*19)%72,1+(i%2),1+(i%2),"#a7c8e3");
  for(let i=0;i<7;i++){
    const x=220+i*44,top=38+(i%3)*13;
    for(let step=0;step<8;step++)rect(x-step*5,top+step*5,10+step*10,5,step<3?"#d6e8f4":"#759cb9");
  }
  for(let i=0;i<12;i++){
    const x=194+i*26,y=58+(i%4)*5;
    rect(x+6,y+16,4,36,"#203851");
    for(let tier=0;tier<3;tier++){
      for(let step=0;step<4;step++)rect(x+6-step*3,y+tier*9+step*4,4+step*6,4,step===0?"#f0f7fc":step===1?"#c6deef":i%2?"#295575":"#214663");
      rect(x-2,y+tier*9+12,7,2,"#dcecf7");
      if(i%3===1){
        rect(x+5,y+tier*9+8,2,2,"#ffe09a");
        rect(x+11,y+tier*9+12,2,2,"#f1847f");
        rect(x+1,y+tier*9+11,2,2,"#f4cc65");
      }
    }
    if(i%3===1){rect(x+6,y-4,3,6,"#ffe29b");rect(x+4,y-2,7,2,"#ffe29b");}
  }
  rect(0,104,480,16,"#163653");
  rect(260,108,220,12,"#c4dff0");
  for(let i=0;i<22;i++)rect(270+i*10,105+(i%3)*5,3,3,"#edf7ff");
  // A stepped trail leads toward the campsite.
  for(let i=0;i<8;i++)rect(310+i*10,116-i*2,26,3,"#8eaec5");
  for(let i=0;i<7;i++)rect(387-i*3,78+i*4,6+i*6,4,"#d9a858");
  rect(384,94,12,12,"#604b30");rect(379,106,27,3,"#192f26");
  // Warm campfire beside the couple.
  rect(311,113,19,3,"#6f4b39");rect(314,111,14,3,"#95633f");
  rect(316,103,10,9,"#e56d37");rect(318,98,6,12,"#ffa640");
  rect(320,94,3,11,"#ffc867");rect(321,104,4,7,"#fff0a7");
  rect(312,102,3,5,"#f39341");rect(326,99,2,3,"#fbd585");
  // Short hair, blue coat.
  rect(340,89,10,8,"#e8c3a2");rect(339,87,12,4,"#263041");
  rect(339,91,3,3,"#263041");rect(340,97,10,12,"#edb95c");
  rect(340,99,10,3,"#b3514b");rect(338,100,3,7,"#edb95c");
  rect(341,109,3,7,"#253b56");rect(347,109,3,7,"#253b56");
  // Long hair falls visibly on both sides of the pink coat.
  rect(360,88,12,17,"#3e2c3c");rect(362,91,7,7,"#ecc9ad");
  rect(360,87,11,5,"#3e2c3c");rect(362,98,9,12,"#df8f9b");
  rect(360,93,3,14,"#3e2c3c");rect(370,93,3,15,"#3e2c3c");
  rect(363,110,3,6,"#253b56");rect(369,110,3,6,"#253b56");
  // Both arms reach the joined hands between the figures.
  rect(350,100,4,4,"#edb95c");rect(352,103,4,3,"#edb95c");
  rect(358,100,4,4,"#df8f9b");rect(356,103,4,3,"#df8f9b");
  rect(354,104,4,3,"#f0c8a3");
  // Small wrapped presents at the tree.
  rect(437,102,7,7,"#d77d82");rect(440,102,1,7,"#ffe2a0");
  rect(445,104,8,5,"#669cbb");rect(448,104,2,5,"#f4dfae");
}
