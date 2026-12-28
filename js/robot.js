// Attract mode plays the table by itself: a small robot that watches the ball and flips a little late or early, like people do.
export class Bot {
  constructor(w,{sigma=.014,miss=.06,trap=.35}={}){this.w=w;this.sigma=sigma;this.miss=miss;this.trap=trap;this.plan={L:null,R:null};this.until={L:0,R:0};this.cd={L:0,R:0};this.hold={L:0,R:0};}
  g(){const r=()=>this.w.rnd();return Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.283*r());}
  tick(){ const w=this.w,t=w.time;
    for(const f of w.flip){ const k=f.btn; if(this.plan[k]||t<this.cd[k])continue;
      for(const b of w.balls){ if(b.layer!==f.layer)continue; const ca=Math.cos(f.a0),sa=Math.sin(f.a0),dx=b.x-f.x,dy=b.y-f.y,al=dx*ca+dy*sa,h=(-dx*sa+dy*ca)*f.dir;
        if(h<-.2||h>4)continue; const vh=(-b.vx*sa+b.vy*ca)*f.dir,va=b.vx*ca+b.vy*sa; const gap=Math.max(0,h-.88); if(vh>3&&gap>.1)continue;
        const T=gap/Math.max(8,-vh), al2=al+va*T; if(T>.09)continue;
        const want=f.id==='U'||f.id==='P'?1.3+w.rnd()*.9:1.35+w.rnd()*1.35;
        if(al2<want||al2>f.len+.75)continue;
        if(w.rnd()<this.miss){this.cd[k]=t+.25;continue;}
        const e=this.g()*this.sigma; this.plan[k]={at:t+Math.max(0,T-.016+e),dur:.1+.05*w.rnd()}; break; } }
    for(const k of ['L','R']){ const p=this.plan[k]; if(p&&t>=p.at){this.until[k]=t+p.dur;this.plan[k]=null;this.cd[k]=t+p.dur+.09;} w.btn[k]=t<this.until[k]; }
  }
}
