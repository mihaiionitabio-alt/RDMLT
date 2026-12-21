module r2_lab_comparison
 use iso_c_binding, only: c_int, c_double
 use iso_fortran_env, only: real64
 implicit none
 private
 public :: lab_richards, lab_marker_fixture
 public :: lab_side, lab_pair, lab_target, lab_crossing, lab_crossing_evidence
contains

 ! Aggregate technical replicates within each run, then weight valid run means equally.
 ! Pooled within-run SD is sqrt(sum(run squared residuals)/sum(run degrees of freedom)).
 ! See Vermeulen et al. NAR 2009, doi:10.1093/nar/gkp721 and the project lab comparison brief.
 subroutine lab_side(n,run,state,cq,counts,stats) bind(c)
  integer(c_int),value :: n
  integer(c_int),intent(in) :: run(*),state(*)
  real(c_double),intent(in) :: cq(*)
  integer(c_int),intent(out) :: counts(8)
  real(c_double),intent(out) :: stats(2)
  integer :: i,j,k,replicates,df
  real(real64) :: run_mean,residual,ss
  counts=0; stats=0; i=1; df=0; ss=0
  do while(i<=n)
   j=i; replicates=0; run_mean=0
   counts(5)=counts(5)+1
   do while(j<=n)
    if(run(j)/=run(i))exit
    k=state(j)
    if(k<1.or.k>4)k=4
    counts(k)=counts(k)+1
    if(k==1)then
     replicates=replicates+1
     residual=cq(j)-run_mean
     run_mean=run_mean+residual/replicates
     ss=ss+residual*(cq(j)-run_mean)
    end if
    j=j+1
   end do
   if(replicates>0)then
    counts(6)=counts(6)+1
    stats(1)=stats(1)+(run_mean-stats(1))/counts(6)
    df=df+replicates-1
   end if
   i=j
  end do
  counts(7)=df
  counts(8)=counts(1)+counts(2)+counts(4)
  if(df>0)stats(2)=sqrt(max(0._real64,ss/df))
 end subroutine

 ! Completed undetected reactions provide evidence for one-sided detection.
 ! A side with no completed calls (unavailable, invalid, or absent) is incomplete.
 integer(c_int) function lab_pair(a,b,am,bm,out) bind(c)
  integer(c_int),intent(in) :: a(8),b(8)
  real(c_double),value :: am,bm
  real(c_double),intent(out) :: out(2)
  out=0
  if(a(1)>0.and.b(1)>0)then
   lab_pair=1; out(1)=bm-am; out(2)=am/2+bm/2
  else if(a(1)>0.and.b(2)>0)then
   lab_pair=2
  else if(a(2)>0.and.b(1)>0)then
   lab_pair=3
  else if(a(2)>0.and.b(2)>0)then
   lab_pair=4
  else
   lab_pair=5
  end if
 end function

 subroutine lab_target(n,classification,delta,counts,bias) bind(c)
  integer(c_int),value :: n
  integer(c_int),intent(in) :: classification(*)
  real(c_double),intent(in) :: delta(*)
  integer(c_int),intent(out) :: counts(5)
  real(c_double),intent(out) :: bias
  integer :: i,k
  counts=0; bias=0
  do i=1,n
   k=classification(i)
   if(k<1.or.k>5)k=5
   counts(k)=counts(k)+1
   if(k==1)bias=bias+(delta(i)-bias)/counts(1)
  end do
 end subroutine

 ! First rising crossing at a common threshold in instrument fluorescence units.
 ! Interpolation is linear and only between adjacent acquired cycles.
 integer(c_int) function lab_crossing(n,cycle,y,acquired,threshold,cq) bind(c)
  integer(c_int),value :: n
  integer(c_int),intent(in) :: cycle(*),acquired(*)
  real(c_double),intent(in) :: y(*)
  real(c_double),value :: threshold
  real(c_double),intent(out) :: cq
  integer(c_int) :: evidence(3)
  lab_crossing=lab_crossing_evidence(n,cycle,y,acquired,threshold,cq,evidence)
 end function

 ! Evidence returns reason, lower sample index and upper sample index (one-based).
 ! Zero means the corresponding acquisition does not exist. Indices address the
 ! original observations even when an acquisition is masked.
 integer(c_int) function lab_crossing_evidence(n,cycle,y,acquired,threshold,cq,evidence) bind(c)
  integer(c_int),value :: n
  integer(c_int),intent(in) :: cycle(*),acquired(*)
  real(c_double),intent(in) :: y(*)
  real(c_double),value :: threshold
  real(c_double),intent(out) :: cq
  integer(c_int),intent(out) :: evidence(3)
  integer,parameter :: crossing=1,first_high=2,gap=3,below=4,insufficient=5
  integer :: i,prior,observed
  cq=0; prior=0; observed=0; lab_crossing_evidence=3
  evidence=[insufficient,0,0]
  do i=1,n
   if(acquired(i)==0)cycle
   observed=observed+1
   if(y(i)>=threshold)then
    evidence=[first_high,prior,i]
    if(prior==0)return
    if(cycle(i)-cycle(prior)/=1)then
     evidence(1)=gap
     return
    end if
    cq=cycle(prior)+(threshold-y(prior))/(y(i)-y(prior))
    evidence(1)=crossing
    lab_crossing_evidence=1
    return
   end if
   prior=i
  end do
  evidence(2)=prior
  if(observed>=2)then
   lab_crossing_evidence=2
   evidence(1)=below
  end if
 end function
 ! Project amplitude and offset onto a fixed normalized Richards shape.
 ! x and y span [0,1]. Return mean square residual in normalized signal units.
 subroutine project_shape(n,x,y,p,cost,amp,offset)
  integer,intent(in)::n
  real(real64),intent(in)::x(n),y(n),p(3)
  real(real64),intent(out)::cost,amp,offset
  real(real64)::g(n),u,soft,b,d,gm,ym,v,cov
  integer::i
  cost=1.e20_real64; amp=0; offset=0
  b=exp(p(2)); d=exp(p(3))
  do i=1,n
   u=(p(1)-x(i))/b
   soft=max(u,0._real64)+log(1._real64+exp(-abs(u)))
   g(i)=exp(-d*soft)
  end do
  gm=sum(g)/n; ym=sum(y)/n
  v=sum((g-gm)**2); cov=sum((g-gm)*(y-ym))
  if(v<n*1.e-12_real64.or.cov<=0)return
  amp=cov/v; offset=ym-amp*gm
  cost=sum((y-(offset+amp*g))**2)/n
 end subroutine

 ! Bounded derivative-free simplex in center, log(width), log(asymmetry).
 subroutine shape_simplex(n,x,y,initial,point,score,converged)
  integer,intent(in)::n
  real(real64),intent(in)::x(n),y(n),initial(3)
  real(real64),intent(out)::point(3),score
  logical,intent(out)::converged
  real(real64),parameter::lo(3)=[-.3_real64,-5.1_real64,-2.5_real64],hi(3)=[1.3_real64,0._real64,2.5_real64]
  real(real64),parameter::steps(3)=[.08_real64,.35_real64,.45_real64]
  real(real64)::p(3,4),f(4),cent(3),r(3),t(3),fr,ft,a,b,tmp(3)
  integer::i,j,k
  do i=1,4
   p(:,i)=initial
  end do
  do i=1,3
   p(i,i+1)=p(i,i+1)+steps(i)
  end do
  do i=1,4
   call project_shape(n,x,y,p(:,i),f(i),a,b)
  end do
  converged=.false.
  do k=1,550
   do i=1,3
    do j=i+1,4
     if(f(j)<f(i))then
      fr=f(i); f(i)=f(j); f(j)=fr
      tmp=p(:,i); p(:,i)=p(:,j); p(:,j)=tmp
     end if
    end do
   end do
   if(max(maxval(abs(p(:,2)-p(:,1))),maxval(abs(p(:,3)-p(:,1))),maxval(abs(p(:,4)-p(:,1))))<1.e-6_real64)then
    converged=.true.;exit
   end if
   cent=(p(:,1)+p(:,2)+p(:,3))/3
   r=max(lo,min(hi,2*cent-p(:,4)))
   call project_shape(n,x,y,r,fr,a,b)
   if(fr<f(1))then
    t=max(lo,min(hi,cent+2*(r-cent)))
    call project_shape(n,x,y,t,ft,a,b)
    if(ft<fr)then
     p(:,4)=t; f(4)=ft
    else
     p(:,4)=r; f(4)=fr
    end if
   else if(fr<f(3))then
    p(:,4)=r;f(4)=fr
   else
    if(fr<f(4))then
     t=(cent+r)/2
    else
     t=(cent+p(:,4))/2
    end if
    call project_shape(n,x,y,t,ft,a,b)
    if(ft<min(fr,f(4)))then
     p(:,4)=t;f(4)=ft
    else
     do j=2,4
      p(:,j)=(p(:,1)+p(:,j))/2
      call project_shape(n,x,y,p(:,j),f(j),a,b)
     end do
    end if
   end if
  end do
  point=p(:,1);score=f(1)
 end subroutine

 ! Return the tangent intercept with the fitted fluorescence baseline in cycles.
 ! Guards require measured support for the lower shoulder, transition and upper plateau.
 integer(c_int) function lab_richards(n,cycle,fluor,out) result(status) bind(c)
  integer(c_int),value::n
  real(c_double),intent(in)::cycle(*),fluor(*)
  real(c_double),intent(out)::out(6)
  real(real64)::x(n),y(n),spread,scale,origin,ymin,initial(3),p(3),best(3)
  real(real64)::s,score,amp,offset,center,width,d,inflect,pred(n),lower,upper,alt
  real(real64),parameter::starts(3)=[-.9_real64,0._real64,1.1_real64]
  integer::i,j,mid
  logical::converged
  status=1;out=0
  if(n<10)return
  do i=2,n
   if(cycle(i)<=cycle(i-1))return
  end do
  origin=cycle(1);scale=cycle(n)-origin
  ymin=minval(fluor(1:n));spread=maxval(fluor(1:n))-ymin
  status=2
  if(spread<=epsilon(spread)*max(abs(ymin),abs(maxval(fluor(1:n))),tiny(spread))*16)return
  x=(cycle(1:n)-origin)/scale; y=(fluor(1:n)-ymin)/spread
  if(sum(y(n-2:n))<=sum(y(1:3)))return
  mid=1
  do i=2,n
   if(abs(y(i)-.5_real64)<abs(y(mid)-.5_real64))mid=i
  end do
  score=1.e20_real64;best=0
  do j=1,3
   initial=[x(mid),-2.5_real64,starts(j)]
   call shape_simplex(n,x,y,initial,p,s,converged)
   if(converged.and.s<score)then
    score=s;best=p
   end if
  end do
  status=3
  if(score>=.0025_real64)return
  call project_shape(n,x,y,best,score,amp,offset)
  center=best(1);width=exp(best(2));d=exp(best(3))
  if(abs(best(3))>2.49_real64.or.best(2)<-5.09_real64.or.best(2)>-.01_real64)return
  inflect=center+width*log(d)
  if(inflect<=0.or.inflect>=1)return
  do i=1,n
   alt=(center-x(i))/width
   pred(i)=exp(-d*(max(alt,0._real64)+log(1+exp(-abs(alt)))))
  end do
  lower=.1_real64;upper=.85_real64
  if(count(pred<=lower)<2.or.count(pred>=upper)<2.or.count(pred>lower.and.pred<upper)<3)return
  out(1)=origin+scale*(inflect-width*(1+1/d))
  if(out(1)<cycle(1).or.out(1)>cycle(n))then
   out=0;return
  end if
  out(2)=origin+scale*center;out(3)=width*scale;out(4)=d
  out(5)=amp*spread;out(6)=ymin+offset*spread
  status=0
 end function

 ! Exact landmarks on a rising Richards model. Thresholds use the inverse
 ! of its fitted fluorescence function, with fraction relative to amplitude.
 subroutine model_markers(center,width,d,amp,base,m)
  real(real64),intent(in)::center,width,d,amp,base
  real(real64),intent(out)::m(5)
  real(real64)::a,v,t,fraction(2)
  integer::i
  fraction=[(30._real64-base)/amp,.6_real64]
  do i=1,2
   t=fraction(i)**(1._real64/d)
   m(i)=center+width*log(t/(1-t))
  end do
  m(3)=center+width*log(d)
  a=(d+1)*(d+2);v=(d+1)*(2*d+1)
  t=2*d**2/(v+sqrt(v*v-4*a*d*d))
  m(4)=center+width*log(t/(1-t))
  m(5)=m(3)-width*(1+1/d)
 end subroutine

 integer(c_int) function lab_marker_fixture(which,x,y,truth,markers,params) result(rc) bind(c)
  integer(c_int),value::which
  real(c_double),intent(out)::x(99),y(99),truth(5),markers(5),params(3)
  real(real64),parameter::centers(3)=[28._real64,28._real64,38._real64]
  real(real64),parameter::widths(3)=[1.2_real64,1.2_real64,.8_real64]
  real(real64),parameter::shapes(3)=[1._real64,.4_real64,1.6_real64]
  real(real64)::c,b,d,fit(6)
  integer::i
  rc=1;x=0;y=0;truth=0;markers=0;params=0
  if(which<1.or.which>3)return
  c=centers(which);b=widths(which);d=shapes(which);params=[c,b,d]
  do i=1,size(x)
   x(i)=1._real64+.5_real64*(i-1)
   y(i)=10._real64+100._real64/(1+exp((c-x(i))/b))**d
  end do
  call model_markers(c,b,d,100._real64,10._real64,truth)
  rc=lab_richards(size(x),x,y,fit)
  if(rc/=0)return
  if(fit(6)>=30.or.fit(6)+fit(5)<=30)then
   rc=3;return
  end if
  call model_markers(fit(2),fit(3),fit(4),fit(5),fit(6),markers)
  markers(5)=fit(1)
 end function
end module
