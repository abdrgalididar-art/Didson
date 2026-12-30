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
  // The same material swatch and silhouette appear in the atlas, drag preview,
  // meadow, action bubbles and orchard. Palette comes from the physical type.
  function specimen(c,r){
    const b=r.color,shine='#fff7d9ab',shadow='#18252b64',edge='#182d32',paper='#ffe5ab';
    const p=(d,color=b,border=edge,width=1.15)=>shape(c,d,color,border,width);
    const mark=(d,color=shine,size=1)=>line(c,d,color,size);
    const ellipse=(x,y,w,h,paint=b,angle=0)=>{oval(c,x,y,w,h,edge,angle);oval(c,x,y,w-.85,h-.85,paint,angle)};
    const ring=(x,y,w,h,paint)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.strokeStyle=paint;c.stroke()};
    const profile=r.profile;
    switch(profile){
      case 'fruit':{
        c.rotate(-.18);
        const size=Math.max(.76,Math.min(1.08,.72+r.length*.38));c.scale(size,size);
        mark('M0 -4Q-1 -10 2 -13','#674d31',2);
        p('M1 -9Q5 -15 11 -11Q8 -5 1 -9','#91d266');
        p('M-1 -6C-12 -11 -15 7 -4 11Q1 13 6 10C14 4 11 -10 -1 -6Z',tone(c,-5,-4,16,'#ffebb7',b,'#683552'));
        mark('M-6 1Q-6 -2 -3 -3',shine,2.15);break;
      }
      case 'dry':
        for(const [x,y] of [[-4,1],[3,-3],[3,5]]){ellipse(x,y,8,5,b,-.38);oval(c,x,y,5,2,shadow,-.38);mark('M'+(x-5)+' '+y+'l5 -3')}
        break;
      case 'juice':case 'jam':case 'jar':{
        const narrow=profile==='juice';
        if(narrow)c.scale(.77,1.12);
        p(narrow?'M-4 -9H4V-6Q8 -4 8 0V8Q8 11 0 11Q-8 11 -8 8V0Q-8 -4 -4 -6Z':'M-8 -6H8L9 -2V8Q8 11 0 11Q-9 11 -9 8V-2Z','#b7dbd8');
        p('M-7 -2Q-4 0 0 -2Q4 -3 7 -2V8Q6 10 0 10Q-7 10 -7 8Z',b,null);
        p(narrow?'M-5 -12H5V-9H-5Z':'M-9 -9H9V-5H-9Z',paper);
        mark('M-5 1V6',shine,1.8);if(profile!=='jar'){oval(c,1,4,4.4,3.2,'#fff1cc');oval(c,1,4,2,2,b)}break;
      }
      case 'twig':case 'brush':
        for(let n=-1;n<=1;n++){c.save();c.rotate(.68+n*.24);p('M-2 -12L2 -10V10L-1 12Z');mark('M0 -8V8');c.restore()}
        mark('M-5 -1L1 5M-3 -4L4 2','#66442c',2.7);mark('M-5 -1L1 5M-3 -4L4 2',paper,1.3);break;
      case 'grit':case 'rock':case 'weight':
        if(profile==='weight')ellipse(0,-6,4,6);
        p('M-11 3L-7 -6L1 -9L8 -6L12 3L7 9L-6 10Z');
        p('M1 -9L8 -6L12 3L7 9L-2 8L3 0Z',shadow,null);
        p('M-7 -6L1 -9L3 0L-5 1Z',shine,null);
        if(profile==='grit'){ellipse(-9,7,4,4);ellipse(5,9,4.5,3);ellipse(10,-3,3,3)}
        break;
      case 'gear':case 'ring':case 'wheel':case 'coil':case 'chain':
        if(profile==='gear')for(let n=0;n<8;n++){c.rotate(Math.PI/4);p('M-2 -12H2V-7H-2Z')}
        c.lineWidth=6;ring(0,0,8,8,edge);c.lineWidth=4.2;ring(0,0,8,8,b);
        if(profile==='wheel'||profile==='gear'){mark('M-7 0H7M0 -7V7M-5 -5L5 5M5 -5L-5 5',b,1.8);ellipse(0,0,3,3,paper)}
        if(profile==='coil'){c.lineWidth=2;ring(0,0,4,4,b);mark('M5 7Q4 13 12 9',b,2.7)}
        if(profile==='chain'){c.lineWidth=2.4;ring(0,-6,3.5,6,paper)}
        mark('M-7 -3Q-6 -7 1 -8',shine,1.55);break;
      case 'basket':case 'bag':case 'sack':case 'pot':case 'bowl':case 'jug':
        if(['basket','bag'].includes(profile)){mark('M-7 0Q-7 -17 0 -11Q7 -13 7 0',edge,3.7);mark('M-7 0Q-7 -17 0 -11Q7 -13 7 0',b,2.1)}
        if(profile==='jug'){ellipse(6,0,6.7,6);oval(c,7,0,3,3.2,edge)}
        if(['pot','sack','jug'].includes(profile)){
          p('M-6 -10H6L4 -5Q14 4 6 10Q0 12 -6 10Q-14 5 -4 -5Z');mark('M-5 -6H5',paper,1.8);
          mark('M-6 5Q-8 2 -4 -1',shine,1.5);break;
        }
        p('M-11 -3Q-10 11 0 11Q10 11 11 -3Z');ellipse(0,-3,11,3.3,b);oval(c,0,-3,8.8,1.65,shadow);
        if(profile!=='bowl'){mark('M-8 2Q0 6 8 2M-6 6Q0 9 6 6M-5 0L-3 10M0 0V10M5 0L3 10',shadow);mark('M-7 1Q0 4 7 1')}
        break;
      case 'spring':case 'reel':case 'roll':
        c.rotate(-.36);if(profile==='reel')p('M-5 -8H5V8H-5Z',paper);
        for(let i=-2;i<=2;i++)ellipse(0,i*3.65,profile==='roll'?9:7,3,b);
        oval(c,0,-7,3,1.5,shadow);mark('M-4 -4V6');break;
      case 'hook':case 'ladle':case 'grip':case 'rod':case 'pin':
        c.rotate(.74);p('M-2 -12H2L3 9L1 12H-2Z');mark('M0 -9V9');
        if(profile==='hook'){mark('M0 -8Q-4 -13 -8 -6L-6 -2',edge,4);mark('M0 -8Q-4 -13 -8 -6L-6 -2',b,2.45)}
        if(profile==='ladle'||profile==='pin')ellipse(0,-7,profile==='pin'?4:7,profile==='pin'?3:6);
        if(profile==='grip'){p('M-4 -3Q-6 4 -3 11H3Q6 4 4 -3Z');mark('M-3 0H3M-3 4H3M-3 8H3',shadow)}
        break;
      case 'frame':case 'grid':{
        const d='M-10 -7L6 -11L10 6L-6 10Z';
        mark(d,edge,4);mark(d,b,2.5);
        if(profile==='grid')mark('M-9 -2L7 -6M-7 4L9 0M-5 -8L-1 8M1 -9L5 7',b,1.7);break;
      }
      case 'tent':case 'wedge':case 'funnel':
        if(profile==='funnel')c.rotate(Math.PI);
        p('M-12 7L-1 -10L6 -7L12 8L1 11Z');p('M-12 7L-1 -10L1 11Z',shadow,null);mark('M0 -8L8 6');break;
      default:{
        const tall=['box','block'].includes(profile),h=tall?7:3;
        p('M-12 -3L3 -10L12 -4V'+(h-4)+'L-3 '+(h+4)+'L-12 '+(h-3)+'Z');
        p('M-12 -3L-3 4L12 -4V'+(h-4)+'L-3 '+(h+4)+'L-12 '+(h-3)+'Z',shadow,null);
        mark('M-12 -3L-3 4L12 -4M-3 4V'+(h+4),edge,1);
        if(profile==='tray')p('M-9 -3L3 -8L9 -4L-3 2Z',shadow,null);
        else if(profile==='fold'||profile==='pad')mark('M-6 -5Q-2 0 3 1M-3 -7L6 -1',shine,2);
        else mark('M-9 -3L2 -8M-6 -1L5 -6M-3 1L8 -4');
      }
    }
  }
  function item(c,i,x,y,scale=1){
    const sample=i>=50&&window.GenesisAtlas?.at(i);if(!glyphs[i]&&!sample)return false;
    c.save();c.translate(x,y);c.scale(scale,scale);
    c.lineCap=c.lineJoin='round';if(sample)specimen(c,sample);else glyphs[i](c);c.restore();return true;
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
