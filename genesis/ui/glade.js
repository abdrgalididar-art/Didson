// Original vector sprites in map units. The ground, tray and drag preview use
// the same shapes; they don't depend on emoji coverage on the device.
window.glade=(()=>{
  'use strict';
  const ink='#182e31';
  function line(c,d,color,w=1){
    c.lineWidth=w;c.strokeStyle=color;c.stroke(new Path2D(d));
  }
  function shape(c,d,color,stroke=ink,w=1.1){
    const p=new Path2D(d);
    c.fillStyle=color;c.fill(p);
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  }
  function oval(c,x,y,w,h,color,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function tone(c,x,y,r,a,b,d){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,a);g.addColorStop(.62,b);g.addColorStop(1,d);return g;
  }
  const glyphs={
    0(c){
      line(c,'M0 -4 Q-1 -10 3 -12',ink,2.8);
      line(c,'M0 -4 Q-1 -10 3 -12','#b68144',1.2);
      shape(c,'M0 -8Q-6 -16 -10 -12Q-8 -5 0 -8Z','#a8df63');
      shape(c,'M0 -5 C-8 -10 -13 -3 -10 4 Q-7 13 0 11 Q7 14 10 3 C13 -6 6 -8 0 -5Z',tone(c,-4,-3,15,'#ffad78','#ff5c48','#bb283d'));
      oval(c,-5.8,-1,1.8,2.7,'#ffedd5',.65);oval(c,3,8,2.8,.8,'#ff8679',-.25);
    },
    1(c){
      shape(c,'M0 -12 C-3 -6 -10 -1 -9 4 C-8 14 8 14 9 4 Q10 -2 0 -12Z',tone(c,-3,-3,14,'#c2ffff','#58cdee','#2574b2'));
      line(c,'M-3 -3 Q-6 0 -5 3','#efffff',2);
      line(c,'M1 8 Q5 7 6 4','#96f2ff',1.3);
    },
    3(c){
      shape(c,'M-12 5 L-9 -4 L-3 -9 L6 -8 L12 0 L11 6 L3 9 L-6 8Z','#82969c');
      shape(c,'M-9 -4 L-3 -9 L6 -8 L4 -3 L-4 0Z','#d7e3d4',null);
      shape(c,'M4 -3 L6 -8 L12 0 L11 6 L6 6Z','#647379',null);
      shape(c,'M-11 5 L-9 -4 L-4 0 L-6 8Z','#b0c1b7',null);
      line(c,'M-7 -4L-3 -7L1 -7','#faffee',1.4);
    },
    5(c){
      shape(c,'M-13 -7L-2 -6L1 -5L13 -7L13 9Q5 8 1 11L-1 11Q-5 8 -13 9Z','#db6046',ink,1.5);
      shape(c,'M-11 -9Q-5 -10 0 -6V8Q-4 5 -11 6Z','#fff3ce','#c28056',1);
      shape(c,'M0 -6Q5 -10 11 -9V6Q5 5 0 8Z','#ffe3b0','#d19d71',1);
      for(const a of [-1,1]){
        c.save();c.scale(a,1);line(c,'M3 -4Q5 -6 9 -6M3 -1Q5 -3 8 -3M3 2Q5 0 9 0','#a67154',.85);c.restore();
      }
      shape(c,'M5 -8L8 -9L8 1L6.5 -1L5 1Z','#56a7a9',null);
    },
    7(c){
      oval(c,0,0,11,11,ink);
      oval(c,0,0,9.9,9.9,tone(c,-3,-4,14,'#fffde8','#f9ebc7','#c3986f'));
      shape(c,'M-3 -4L2 -5L5 0L0 4L-5 1Z',ink,null);
      for(let i=0;i<5;i++){
        c.rotate(2*Math.PI/5);
        shape(c,'M-4 -9L0 -11L3 -10L2 -8L-2 -7Z',ink,null);
        line(c,'M-2 -7L-2 -3',ink,.85);
      }
    },
    21(c){
      shape(c,'M-12 3Q-13 -6 0 -8Q11 -10 12 0Q14 7 2 9Q-10 11 -12 3Z','#ba632e');
      oval(c,-.6,-1.7,11.2,6.6,'#f1a64a',-.18);
      for(const x of [-7,-2,3])line(c,'M'+x+' -5l3 5','#fff1a4',2);
    },
    pie(c){
      shape(c,'M-12 -2L-9 7Q0 12 9 7L12 -2Z','#a05032');
      oval(c,0,-2,12,7,ink);oval(c,0,-2,11,6,'#ffce75');oval(c,0,-2,9,4.8,'#ad432c');
      for(const x of [-6,-1,4]){
        line(c,'M'+(x-2)+' -4l6 6M'+(x-1)+' 1l5 -6','#ffd779',1.6);
      }
    },
    stew(c){
      shape(c,'M-12 -2Q-11 9 0 10Q11 9 12 -2Z','#9cd1c8');
      oval(c,0,-2,12,6,ink);oval(c,0,-2,10.8,4.8,'#ffe1a5');oval(c,0,-1,10,3.8,'#b74624');
      for(const x of [-6,-2,2,6])oval(c,x,x%3,2.2,1.5,x<0?'#f9c869':'#fff3ab');
      line(c,'M-7 4Q-4 7 1 7','#429785',1.8);
    },
    sprout(c){
      oval(c,0,8,9,3,'#633e2a');line(c,'M0 8Q2 3 -2 -5','#203a30',3);
      shape(c,'M0 2 Q-13 1 -10 -8 Q-1 -8 0 2Z','#9ec850');
      shape(c,'M1 1 Q-1 -11 11 -11Q12 -1 1 1Z','#cef06e');
    },
    tree(c){
      line(c,'M0 10L0 -4M0 7L7 0',ink,5);line(c,'M0 10L0 -4M0 7L7 0','#cf904d',3);
      for(const x of [-5,5,0]){const y=x===0?-6:-2;oval(c,x,y,8,7,ink);oval(c,x,y,7,6,x===0?'#bbdf6c':'#70b469')}
    },
    30(c){
      for(let i=0;i<4;i++){
        c.save();c.translate(0,3-i*2);
        const d='M10 0C10 7 -10 7 -10 0C-10 -8 10 -8 10 0';
        line(c,d,'#493529',4);line(c,d,'#e0a55c',2.5);line(c,'M-8 -3Q-5 -6 0 -6','#ffdf94',1);
        c.restore();
      }
      const end='M-5 -7Q-8 1 -2 8Q2 12 7 9L11 7';
      line(c,end,'#693e2a',4);line(c,end,'#ffca78',2.2);
    },
    47(c){
      line(c,'M-8 -11L-8 8M4 -11V7M-4 4L-4 12M9 3V11',ink,4.4);
      line(c,'M-8 -11L-8 8M4 -11V7M-4 4L-4 12M9 3V11','#c27a45',2.5);
      shape(c,'M-10 -12 Q-4 -14 6 -12V-6Q0 -5 -10 -6Z','#eeb06a');
      line(c,'M-8 -10Q-4 -11 4 -10','#ffdf94',1.5);
      shape(c,'M-10 0L5 -1L11 3V6L-4 7L-10 3Z','#b86736');
      shape(c,'M-10 0L5 -1L11 3L-4 4Z','#ffd483','#8e4b31',.8);
      line(c,'M-4 4L-4 6','#844523',1);
    },
    48(c){
      c.rotate(.69);
      shape(c,'M-1.5 -3L-2.4 11Q0 15 2.4 11L1.5 -3Q6 -5 5 -9C4 -16 -4 -16 -5 -9Q-6 -5 -1.5 -3Z','#d8e6e6',ink,1.3);
      oval(c,0,-8,3.5,4.65,'#7d9bab');
      line(c,'M-2 -7Q-1 -3 2 -6M-1 2V10','#fafffe',1.4);
    },
    49(c){
      line(c,'M3 0L12 -10',ink,5.5);line(c,'M3 0L12 -10','#dd8753',3.4);
      line(c,'M9 -8L11 -10','#ffdb8e',1.25);
      oval(c,-3,4,11,8.6,ink);oval(c,-3,4,10.2,7.5,'#718b96');
      oval(c,-3,1.5,10.6,8,'#e1e7d9');oval(c,-3,1.5,9.4,6.9,'#293847');
      oval(c,-3,2.5,7.8,5.3,'#435461');
      line(c,'M-10 1Q-9 -2 -5 -2.7','#879eab',1.5);
    }
  };
  function item(c,i,x,y,scale=1){
    if(!glyphs[i])return false;
    c.save();c.translate(x,y);c.scale(scale,scale);
    c.lineCap=c.lineJoin='round';glyphs[i](c);c.restore();return true;
  }
  function meadow(c,rand){
    // Painted once per WebView. Only the foreground changes with the clock.
    c.save();c.lineCap=c.lineJoin='round';
    for(let i=0;i<360;i++){
      const x=rand()*360,y=rand()*280;
      if(y>174+x*1.15||y<x*.85-210)continue;
      const r=rand()*1.9+.5;
      oval(c,x,y,r*2.1,r,'#c7ea8320',-.6);
      if(i%4)continue;
      for(let k=-1;k<=1;k++){
        oval(c,x+k*1.2,y,r*.4,r+1,k===0?'#d3ec8666':'#8dd97a88',k*.72);
      }
    }
    for(const [x,y,r] of [[6,19,39],[39,-4,28],[100,-7,28],[2,95,21],[1,145,22],[125,287,31],[214,284,24],[307,285,48],[359,247,30],[367,146,29],[351,104,21],[187,-10,27]]){
      oval(c,x+4,y+9,r*1.25,r*.9,'#0a292758');
      for(let layer=0;layer<4;layer++){
        const size=1-layer*.21,tint=['#13453d','#226047','#378159','#66a767'][layer];
        for(let k=0;k<11;k++){
          const t=(k+layer*.4)*.5712;
          const px=x+Math.cos(t)*r*size*.8-layer,py=y+Math.sin(t)*r*size*.7-2*layer;
          const w=r*(.22+rand()*.28);
          oval(c,px,py+1.7,w,w*.69,'#153f36',t);
          oval(c,px,py,w,w*.69,tint,t);
          oval(c,px-1,py-1,w*.85,.65,'#cefa9b4f',t);
          if(k%2===0)oval(c,px-2,py-w*.4,w*.48,w*.21,'#c7f28b38',t*.3);
        }
      }
    }
    for(const [x,y] of [[32,58],[52,27],[114,14],[154,18],[12,131],[21,170],[52,242],[100,265],[160,256],[243,266],[268,249],[332,225],[345,176],[335,119],[308,48],[256,24]]){
      for(let j=0;j<5;j++){
        const px=x+rand()*16-8,py=y+rand()*10-5,sz=rand()*.64+.43;
        oval(c,px,py+2,2.7,1.45,'#103b335e');
        oval(c,px-2.4,py+1,1,3,'#88c368',-.92);
        const shade=(j+x)%4===0?'#ffac80':(j+y)%3===0?'#e1c7ff':'#fff9cd';
        for(let k=0;k<5;k++){
          const t=k*1.257;
          oval(c,px+Math.cos(t)*sz*1.6,py+Math.sin(t)*sz*1.5,sz*1.4,sz,shade,t);
        }
        oval(c,px,py,sz,sz,'#ffbe4c');
      }
    }
    for(const [x,y] of [[11,194],[47,269],[329,33],[343,88],[287,19]]){
      for(let n=0;n<4;n++){
        const px=x+n*3,py=y+rand()*8;
        oval(c,px,py,1.1,6+rand()*4,n%2?'#b4cc75':'#8eba71',(n-2)*.29);
      }
      oval(c,x,y-5,1.5,4,'#edb572',-.45);
    }
    // Light from the break in the canopy at the upper left.
    const sun=c.createLinearGradient(52,0,193,238);
    sun.addColorStop(0,'#fff8af29');sun.addColorStop(1,'#f2f9a600');
    for(const d of ['M36 -3 L62 -3 L210 255Z','M75 -3L114 -3L250 212Z','M128 -4L144 -4L272 177Z'])shape(c,d,sun,null);
    for(let i=0;i<35;i++){
      const x=55+rand()*199,y=25+rand()*196;
      oval(c,x,y,rand()*7+2,rand()*3+1,'#ffffa412',-.45);
    }
    c.restore();
  }
  return {item,meadow};
})();
