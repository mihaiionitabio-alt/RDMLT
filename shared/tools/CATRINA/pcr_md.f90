! SPDX-License-Identifier: GPL-3.0-only
! Coarse-grained 3-D molecular simulation of one illustrated RT and PCR cycle (teaching model).
!  - DNA/RNA: 3 beads per nucleotide (phosphate P, sugar S, base B) on ideal B-form geometry
!    (rise 3.38 A, twist 36 deg/bp; P r=8.9 A, S r=6.2 A, B r=4.0 A; antiparallel strands).
!  - Dynamics: overdamped Langevin (Brownian) motion; backbone bonds always; an elastic network of
!    native distances holds only base-paired regions in the helix; unpaired strands are flexible.
!  - Base pairing: Metropolis Monte Carlo per base pair with SantaLucia (1998) unified nearest-
!    neighbour dH/dS, a salt term, duplex initiation and the bimolecular (strand concentration) cost;
!    a pair can only form when the two sugars are within 16 A (no long-range jumping).
!  - Polymerase: real C-alpha atoms of PDB 8UCU (Xenopus laevis DNA polymerase alpha with primer/template,
!    Mullins et al. 2024) aligned on the growing 3' end; dNTP particles diffuse and are incorporated.
!  - Hydrolysis probe: removed nucleotide by nucleotide from its 5' end when the polymerase reaches it;
!    fluorescence follows the simulated reporter-quencher distance, E = 1/(1+(r/R0)^6), R0 = 60 A.
! Illustrative 60-nt amplicon designed in silico with the same parameters (primer Tm ~63-64 C, probe
! Tm ~69 C, duplex Tm ~85 C at 0.2 uM); not a PRAME assay. Not a validated assay model: sequence, time scaling, restraints and accelerated search are teaching
! choices. The acquired curve comes from the assay engine, not from this view.
module pcr_md
 use iso_c_binding
 use, intrinsic :: ieee_arithmetic, only: ieee_is_finite
 use r2_framebuffer
 use prame_scene
 use native_structure
 implicit none
 integer,parameter::nn=60,ns=5,ndn=36,nfree=30
 character(len=nn),parameter::seq='TCGCTCAAACCAGTCGGTCCTAGCCTGCGACGGCCCGTGTCGCTCCAATCGCTGGTGAAG'
 integer,parameter::lp=20,pa=22,pb=39               ! primer length; probe covers slots pa..pb on T1
 integer,parameter::role(ns)=[1,2,2,1,2]            ! T1, T2, N1, N2, probe
 integer,parameter::dsa(4)=[1,1,4,1],dsb(4)=[2,3,2,5]  ! duplex d: strand in role 1, strand in role 2
 real(c_double),parameter::sc=1d0/78d0,r0f=60d0,kbond=3d0,kenm=1d0
 real(c_double),save::x(3,3,nn,ns),ideal(3,3,nn,2),tclock=0,temp=60,emission=0,efret=0,inc_timer=0,rt_progress=0
 logical,save::ex(nn,ns)=.false.,pr(nn,4)=.false.,ready=.false.,pol1=.false.,pol2=.false.,released=.false.
 integer,save::md_mode=0,k1=0,k2=0,nfr=0,cycle_loop=0
 integer(8),save::seed=20261130_8
 real(c_double),save::md_remainder=0
 real(c_double),parameter::md_step_seconds=1d0/30
 real(c_double),save::dn(3,ndn),fr(3,3,nfree),rep_free(3)
 integer,save::dnb(ndn),frb(nfree)
 ! elastic-network templates for one duplex: (role a, bead a, role b, bead b, slot offset, rest)
 integer,save::nt=0,ta(4,400)
 real(c_double),save::trest(400)
 real(c_double),save::pol_atom(3,900),pol_act(3),pol_ax(3),pol_rad(3)
 integer,save::npol=0
 character(len=40),save::md_stage=''
contains
 function urand() result(u)
  real(c_double)::u
  seed=mod(seed*48271_8,2147483647_8);u=real(seed,c_double)/2147483647d0
 end function
 function gauss() result(g)
  real(c_double)::g,a,b
  a=max(1d-12,urand());b=urand();g=sqrt(-2*log(a))*cos(6.283185307d0*b)
 end function
 function comp(c) result(d)
  character,intent(in)::c
  character::d
  select case(c)
  case('A');d='T'
  case('T');d='A'
  case('G');d='C'
  case default;d='G'
  end select
 end function
 subroutine nnstack(a,b,dh,ds)
  ! SantaLucia 1998 unified parameters for 5'-ab-3' / 3'-a'b'-5' (kcal/mol, cal/mol/K).
  character,intent(in)::a,b
  real(c_double),intent(out)::dh,ds
  character(len=2)::p
  p=a//b
  select case(p)
  case('AA','TT');dh=-7.9d0;ds=-22.2d0
  case('AT');dh=-7.2d0;ds=-20.4d0
  case('TA');dh=-7.2d0;ds=-21.3d0
  case('CA','TG');dh=-8.5d0;ds=-22.7d0
  case('GT','AC');dh=-8.4d0;ds=-22.4d0
  case('CT','AG');dh=-7.8d0;ds=-21.0d0
  case('GA','TC');dh=-8.2d0;ds=-22.2d0
  case('CG');dh=-10.6d0;ds=-27.2d0
  case('GC');dh=-9.8d0;ds=-24.4d0
  case default;dh=-8.0d0;ds=-19.9d0
  end select
  ds=ds-.7d0                                   ! salt correction, ~0.15 M monovalent equivalent
 end subroutine
 function illustrative_tm(lo,hi,sodium,concentration) result(tm)
  ! Non-self-complementary perfect DNA duplex, no Mg/dNTP corrections or mismatch model.
  integer,intent(in)::lo,hi
  real(c_double),intent(in)::sodium,concentration
  real(c_double)::tm,dh,ds,h,e
  integer::i
  tm=-huge(1d0)
  if(lo<1.or.hi>nn.or.hi<=lo)return
  if(.not.ieee_is_finite(sodium).or..not.ieee_is_finite(concentration))return
  if(sodium<=0.or.concentration<=0)return
  dh=.2d0;ds=-5.6d0
  do i=lo,hi-1
   call nnstack(seq(i:i),seq(i+1:i+1),h,e)
   ! nnstack contains the toy animation's -0.7 salt term; undo it here.
   dh=dh+h;ds=ds+e+.7d0
  end do
  do i=1,2
   if(i==1)then
    if(seq(lo:lo)/='A'.and.seq(lo:lo)/='T')cycle
   else
    if(seq(hi:hi)/='A'.and.seq(hi:hi)/='T')cycle
   end if
   dh=dh+2.2d0;ds=ds+6.9d0
  end do
  ds=ds+.368d0*(hi-lo)*log(sodium)
  tm=1000*dh/(ds+1.987d0*log(concentration/4d0))-273.15d0
 end function
 function gstack(i) result(g)
  integer,intent(in)::i
  real(c_double)::g,dh,ds
  call nnstack(seq(i:i),seq(i+1:i+1),dh,ds);g=dh-(temp+273.15d0)*ds/1000d0
 end function
 subroutine helix_point(r,ph,z,i,p)
  real(c_double),intent(in)::r,ph,z
  integer,intent(in)::i
  real(c_double),intent(out)::p(3)
  real(c_double)::a
  a=(ph+36d0*(i-1))*3.141592653589793d0/180d0
  p=[z+3.38d0*(i-1)-3.38d0*(nn-1)/2,r*cos(a),r*sin(a)]
 end subroutine
 subroutine build_ideal()
  integer::i,ra,rb,a,b,d,j
  real(c_double)::s,dd
  do i=1,nn
   do ra=1,2
    s=merge(1d0,-1d0,ra==1)
    call helix_point(8.9d0,95d0*s,2.2d0*s,i,ideal(:,1,i,ra))
    call helix_point(6.2d0,60d0*s,1.9d0*s,i,ideal(:,2,i,ra))
    call helix_point(4.0d0,45d0*s,.4d0*s,i,ideal(:,3,i,ra))
   end do
  end do
  nt=0;i=nn/2
  do ra=1,2
   do a=1,3
    do rb=1,2
     do b=1,3
      do d=0,2
       if(d==0.and.(rb<ra.or.(rb==ra.and.b<=a)))cycle
       j=i+d;dd=sqrt(sum((ideal(:,a,i,ra)-ideal(:,b,j,rb))**2))
       if(dd<13d0.and.nt<400)then
        nt=nt+1;ta(:,nt)=[ra*10+a,rb*10+b,d,0];trest(nt)=dd
       end if
       if(d>0)then
        j=i-d;dd=sqrt(sum((ideal(:,a,i,ra)-ideal(:,b,j,rb))**2))
        if(dd<13d0.and.nt<400.and.ra/=rb)then
         nt=nt+1;ta(:,nt)=[ra*10+a,rb*10+b,-d,0];trest(nt)=dd
        end if
       end if
      end do
     end do
    end do
   end do
  end do
 end subroutine
 subroutine polymerase_frame()
  ! 8UCU structure 1: C-alpha atoms (kinds 1,2), nucleic-acid axis by power iteration, active site
  ! at the primer terminus (kind 6) and axis direction toward the primer (already synthesized side).
  integer::i,k,it
  real(c_double)::c(3),cv(3,3),v(3),w(3),p(3),act(3),pc(3),n4
  c=0;k=0;act=0;pc=0;n4=0
  do i=st_first(1),st_last(1)
   if(st_kind(i)==3.or.st_kind(i)==4)then
    c=c+st_xyz(:,i)/10d0;k=k+1
   end if
   if(st_kind(i)==6)act=act+st_xyz(:,i)/10d0
   if(st_kind(i)==4)then
    pc=pc+st_xyz(:,i)/10d0;n4=n4+1
   end if
  end do
  c=c/k;act=act/count(st_kind(st_first(1):st_last(1))==6);pc=pc/n4
  cv=0
  do i=st_first(1),st_last(1)
   if(st_kind(i)==3.or.st_kind(i)==4)then
    p=st_xyz(:,i)/10d0-c
    cv(:,1)=cv(:,1)+p*p(1);cv(:,2)=cv(:,2)+p*p(2);cv(:,3)=cv(:,3)+p*p(3)
   end if
  end do
  v=[1d0,1d0,1d0]
  do it=1,60
   w=matmul(cv,v);v=w/sqrt(sum(w*w))
  end do
  if(sum((pc-act)*v)<0)v=-v
  pol_ax=v;p=act-c;pol_rad=p-sum(p*v)*v;pol_rad=pol_rad/max(1d-9,sqrt(sum(pol_rad**2)));pol_act=act
  npol=0
  do i=st_first(1),st_last(1)
   if((st_kind(i)==1.or.st_kind(i)==2).and.npol<900)then
    npol=npol+1;pol_atom(:,npol)=st_xyz(:,i)/10d0-act
   end if
  end do
 end subroutine
 subroutine md_reset(mode)
  integer,intent(in)::mode
  integer::i,b
  if(nt==0)then
   call build_ideal();call polymerase_frame()
  end if
  md_remainder=0;md_mode=mode;ex=.false.;pr=.false.;pol1=.false.;pol2=.false.;released=.false.;nfr=0;inc_timer=0;tclock=0
  do i=1,nn
   do b=1,3
    x(:,b,i,1)=ideal(:,b,i,1);x(:,b,i,2)=ideal(:,b,i,2)
   end do
  end do
  ex(:,1)=.true.
  if(mode==2)then
   ex(:,2)=.true.;pr(:,1)=.true.;temp=60
   ! primers and probe start free in solution (translated copies of their duplex positions)
   do i=nn-lp+1,nn
    ex(i,3)=.true.
    do b=1,3
     x(:,b,i,3)=ideal(:,b,i,2)+[0d0,-35d0,40d0]
    end do
   end do
   do i=1,lp
    ex(i,4)=.true.
    do b=1,3
     x(:,b,i,4)=ideal(:,b,i,1)+[0d0,-35d0,-40d0]
    end do
   end do
   do i=pa,pb
    ex(i,5)=.true.
    do b=1,3
     x(:,b,i,5)=ideal(:,b,i,2)+[0d0,30d0,55d0]
    end do
   end do
   k1=nn-lp+1;k2=lp
  else
   ! RT: RNA template (strand 1) with a 15-nt DNA primer annealed at its 3' end region.
   temp=50
   do i=nn-14,nn
    ex(i,3)=.true.;pr(i,2)=.true.
    do b=1,3
     x(:,b,i,3)=ideal(:,b,i,2)
    end do
   end do
   k1=nn-14;pol1=.true.
  end if
  do i=1,ndn
   dn(:,i)=[urand()*220-110,urand()*90-45,urand()*120-60];dnb(i)=1+mod(i,4)
  end do
  ready=.true.
 end subroutine
 function bead_of(s,b,i) result(p)
  integer,intent(in)::s,b,i
  real(c_double)::p(3)
  p=x(:,b,i,s)
 end function
 subroutine profile(t,tc,stage)
  ! Illustrated three-step cycle on a 12 s loop (time-scaled; not a laboratory protocol).
  real(c_double),intent(in)::t
  real(c_double),intent(out)::tc
  character(len=*),intent(out)::stage
  if(t<.6d0)then
   tc=72+23*t/.6d0;stage='Heating to 95 C'
  else if(t<3.4d0)then
   tc=95;stage='95 C: base pairs open, strands separate'
  else if(t<4.1d0)then
   tc=95-35*(t-3.4d0)/.7d0;stage='Cooling to 60 C'
  else if(t<6.6d0)then
   tc=60;stage='60 C: probe and primers anneal'
  else if(t<7.0d0)then
   tc=60+12*(t-6.6d0)/.4d0;stage='Heating to 72 C'
  else
   tc=72;stage='72 C: polymerase extends, probe cleaved'
  end if
 end subroutine
 subroutine md_profile_at(t,tc)
  real(c_double),intent(in)::t
  real(c_double),intent(out)::tc
  character(len=40)::st
  call profile(t,tc,st)
 end subroutine
 function partner_free(d,i) result(ok)
  ! A nucleotide may be base-paired in one duplex only.
  integer,intent(in)::d,i
  logical::ok
  integer::e
  ok=ex(i,dsa(d)).and.ex(i,dsb(d))
  if(.not.ok)return
  do e=1,4
   if(e==d)cycle
   if(pr(i,e).and.(dsa(e)==dsa(d).or.dsb(e)==dsb(d).or.dsa(e)==dsb(d).or.dsb(e)==dsa(d)))ok=.false.
  end do
 end function
 subroutine mc_pairs(dt)
  ! Nucleation-zipper kinetics. Zipping/fraying: Metropolis per base pair with nearest-neighbour
  ! stacks and initiation. Nucleation of a new duplex is a kinetic event (accelerated rate) allowed
  ! only when the whole complementary stretch is thermodynamically favoured, including the
  ! bimolecular cost RT ln(4/C); the strands must already be close (sugars within 14 A).
  real(c_double),intent(in)::dt
  integer::d,i,it,np,c,lo,hi,j
  real(c_double)::de,rt,gnuc,dist,gtot,ginit
  logical::lft,rgt,ok
  rt=1.987d-3*(temp+273.15d0);gnuc=rt*log(4d0/2d-7);ginit=.2d0+(temp+273.15d0)*5.7d-3
  do d=1,4
   if(md_mode==1.and.d/=2)cycle
   np=count(pr(:,d))
   if(np==0)then
    lo=0;hi=0
    do i=1,nn
     if(ex(i,dsa(d)).and.ex(i,dsb(d)))then
      if(lo==0)lo=i
      hi=i
     end if
    end do
    if(lo==0)cycle
    gtot=gnuc+ginit
    do i=lo,hi-1
     gtot=gtot+gstack(i)
    end do
    if(gtot>=0)cycle
    if(urand()>1-exp(-3d0*dt))cycle
    c=(lo+hi)/2;ok=.true.
    do j=max(lo,c-2),min(hi,c+3)
     if(.not.partner_free(d,j))ok=.false.
     if(sqrt(sum((x(:,2,j,dsa(d))-x(:,2,j,dsb(d)))**2))>16d0)ok=.false.
    end do
    if(ok)then
     do j=max(lo,c-2),min(hi,c+3)
      pr(j,d)=.true.
     end do
    end if
    cycle
   end if
   do it=1,2
    do i=1,nn
     if(urand()>.6d0)cycle
     lft=.false.;rgt=.false.
     if(i>1)lft=pr(max(1,i-1),d)
     if(i<nn)rgt=pr(min(nn,i+1),d)
     de=0
     if(lft)de=de+gstack(i-1)
     if(rgt)de=de+gstack(i)
     if(lft.and.rgt)then
      de=de-ginit
     else if(.not.lft.and..not.rgt)then
      de=de+ginit
     end if
     if(pr(i,d))then
      if(d==2.and.pol1.and.i>=k1.and.i<=k1+3)cycle    ! held in the polymerase
      if(d==3.and.pol2.and.i<=k2.and.i>=k2-3)cycle
      if(np==1)de=de+gnuc
      if(urand()<exp(min(0d0,de/rt)))then
       pr(i,d)=.false.;np=np-1
       if(np==0)exit
      end if
     else
      if(.not.lft.and..not.rgt)cycle               ! new domains only by nucleation
      if(.not.partner_free(d,i))cycle
      dist=sqrt(sum((x(:,2,i,dsa(d))-x(:,2,i,dsb(d)))**2))
      if(dist>16d0)cycle
      if(urand()<exp(min(0d0,-de/rt)))then
       pr(i,d)=.true.;np=np+1
      end if
     end if
    end do
    if(np==0)exit
   end do
  end do
 end subroutine
 subroutine add_force(f,s,b,i,v)
  real(c_double),intent(inout)::f(3,3,nn,ns)
  integer,intent(in)::s,b,i
  real(c_double),intent(in)::v(3)
  f(:,b,i,s)=f(:,b,i,s)+v
 end subroutine
 subroutine spring(f,s1,b1,i1,s2,b2,i2,k,r0)
  real(c_double),intent(inout)::f(3,3,nn,ns)
  integer,intent(in)::s1,b1,i1,s2,b2,i2
  real(c_double),intent(in)::k,r0
  real(c_double)::d(3),r,g(3)
  d=x(:,b2,i2,s2)-x(:,b1,i1,s1);r=sqrt(sum(d*d));if(r<1d-9)return
  g=k*(r-r0)*d/r;f(:,b1,i1,s1)=f(:,b1,i1,s1)+g;f(:,b2,i2,s2)=f(:,b2,i2,s2)-g
 end subroutine
 subroutine md_forces(f)
  real(c_double),intent(out)::f(3,3,nn,ns)
  integer::s,i,j,d,t,ra,a,rb,b,sa,sb,s2,n
  real(c_double)::dv(3),r,c(3),tgt(3),gain,c2(3)
  f=0
  ! backbone bonds and weak bending (single strands stay semiflexible)
  do s=1,ns
   do i=1,nn
    if(.not.ex(i,s))cycle
    call spring(f,s,1,i,s,2,i,kbond,sqrt(sum((ideal(:,1,i,role(s))-ideal(:,2,i,role(s)))**2)))
    call spring(f,s,2,i,s,3,i,kbond,sqrt(sum((ideal(:,2,i,role(s))-ideal(:,3,i,role(s)))**2)))
    j=i+1;if(role(s)==2)j=i-1
    if(j>=1.and.j<=nn)then
     if(ex(j,s))call spring(f,s,2,i,s,1,j,kbond,sqrt(sum((ideal(:,2,i,role(s))-ideal(:,1,j,role(s)))**2)))
    end if
    if(i+2<=nn)then
     if(ex(min(nn,i+2),s))call spring(f,s,2,i,s,2,i+2,.15d0,12.5d0)
    end if
   end do
  end do
  ! elastic network on base-paired slots of each duplex
  do d=1,4
   sa=dsa(d);sb=dsb(d)
   do i=1,nn
    if(.not.pr(i,d))cycle
    do t=1,nt
     j=i+ta(3,t);if(j<1.or.j>nn)cycle
     if(.not.pr(j,d))cycle
     ra=ta(1,t)/10;a=mod(ta(1,t),10);rb=ta(2,t)/10;b=mod(ta(2,t),10)
     s=sa;if(ra==2)s=sb
     s2=sa;if(rb==2)s2=sb
     call spring(f,s,a,i,s2,b,j,kenm,trest(t))
    end do
   end do
  end do
  ! soft repulsion between sugars of different strands (excluded volume)
  do s=1,ns
   do s2=s+1,ns
    do i=1,nn
     if(.not.ex(i,s))cycle
     do j=1,nn
      if(.not.ex(j,s2))cycle
      dv=x(:,2,j,s2)-x(:,2,i,s);r=sum(dv*dv)
      if(r<49d0.and.r>1d-6)then
       r=sqrt(r);dv=dv/r*1.2d0*(7-r);f(:,2,i,s)=f(:,2,i,s)-dv;f(:,2,j,s2)=f(:,2,j,s2)+dv
      end if
     end do
    end do
   end do
  end do
  ! viewing restraints: templates are gently held extended along x in two bands (z = +-58 A)
  ! once their duplex has melted; restraint is weak compared with base pairing.
  do s=1,2
   n=count(pr(:,1))
   do i=1,nn
    if(.not.ex(i,s))cycle
    if(md_mode==2.and.n>0)then
     tgt=0
    else
     tgt=[0d0,0d0,58d0];if(s==2)tgt=[0d0,0d0,-58d0]
     if(md_mode==1)tgt=0
    end if
    do b=2,2
     dv=ideal(:,b,i,role(s))+tgt-x(:,b,i,s)
     f(:,b,i,s)=f(:,b,i,s)+.05d0*dv
    end do
   end do
  end do
  ! accelerated diffusional search: below their melting range unpaired primers/probe drift toward
  ! complementary sites (search time is not simulated); stops at nucleation.
  if(md_mode==2.and.temp<75)then
   gain=.3d0
   do d=2,4
    if(count(pr(:,1))>5)cycle
    sa=dsa(d);sb=dsb(d);s=sb;s2=sa
    if(d==3)then
     s=sa;s2=sb
    end if
    do i=1,nn
     if(.not.ex(i,s))cycle
     if(pr(i,d))cycle
     c=x(:,2,i,s2)-ideal(:,2,i,role(s2))
     do b=1,3
      tgt=ideal(:,b,i,role(s))+c
      f(:,b,i,s)=f(:,b,i,s)+gain*(tgt-x(:,b,i,s))
     end do
    end do
   end do
  end if
  ! loose box for free single strands
  do s=1,ns
   do i=1,nn
    if(.not.ex(i,s))cycle
    do b=1,3
     c2=x(:,b,i,s)
     if(abs(c2(1))>130)f(1,b,i,s)=f(1,b,i,s)-.2d0*(c2(1)-sign(130d0,c2(1)))
     if(abs(c2(2))>60)f(2,b,i,s)=f(2,b,i,s)-.2d0*(c2(2)-sign(60d0,c2(2)))
     if(abs(c2(3))>95)f(3,b,i,s)=f(3,b,i,s)-.2d0*(c2(3)-sign(95d0,c2(3)))
    end do
   end do
  end do

 end subroutine
 subroutine place_new(s,i,tpl,d)
  ! New nucleotide i of strand s at its ideal duplex position relative to the template's sugar.
  integer,intent(in)::s,i,tpl,d
  real(c_double)::c(3)
  integer::b
  c=x(:,2,i,tpl)-ideal(:,2,i,role(tpl))
  do b=1,3
   x(:,b,i,s)=ideal(:,b,i,role(s))+c
  end do
  ex(i,s)=.true.;pr(i,d)=.true.
 end subroutine
 subroutine release_probe(i)
  integer,intent(in)::i
  integer::b
  if(nfr<nfree)then
   nfr=nfr+1;frb(nfr)=i
   do b=1,3
    fr(:,b,nfr)=x(:,b,i,5)
   end do
  end if
  if(i==pb)released=.true.
  ex(i,5)=.false.;pr(i,4)=.false.
 end subroutine
 subroutine extend(dt)
  real(c_double),intent(in)::dt
  real(c_double)::rate
  ! Incorporation rate (time-scaled): about 10 nt per illustrated second at 72 C; RT follows progress.
  if(md_mode==1)then
   do while(k1>1.and.k1>nn-14-int(rt_progress*(nn-15)))
    k1=k1-1;call place_new(3,k1,1,2)
   end do
   return
  end if
  if(temp<68)return
  rate=10d0;inc_timer=inc_timer+dt*rate
  if(.not.pol1.and.pr(nn-lp+1,2))pol1=.true.
  if(.not.pol2.and.pr(lp,3))pol2=.true.
  do while(inc_timer>=1)
   inc_timer=inc_timer-1
   if(pol1.and.k1>1)then
    if(ex(k1-1,5))call release_probe(k1-1)   ! 5'->3' exonuclease removes the probe nucleotide ahead
    if(.not.any([pr(k1-1,1),pr(k1-1,4)]))then
     k1=k1-1;call place_new(3,k1,1,2);call consume(k1,1)
    end if
   end if
   if(pol2.and.k2<nn)then
    if(.not.pr(k2+1,1))then
     k2=k2+1;call place_new(4,k2,2,3);call consume(k2,2)
    end if
   end if
  end do
 end subroutine
 subroutine consume(i,tpl)
  ! the nearest matching dNTP particle is the one incorporated; it re-enters the bath far away
  integer,intent(in)::i,tpl
  integer::j,best
  real(c_double)::dmin,d
  dmin=1d30;best=1
  do j=1,ndn
   d=sum((dn(:,j)-x(:,3,i,tpl))**2)
   if(d<dmin.and.dnb(j)==base_index(comp(seq(i:i)),tpl))then
    dmin=d;best=j
   end if
  end do
  dn(:,best)=[sign(110d0,urand()-.5d0),urand()*90-45,urand()*120-60]
 end subroutine
 function base_index(c,tpl) result(k)
  character,intent(in)::c
  integer,intent(in)::tpl
  integer::k
  character::cc
  cc=c;if(tpl==2)cc=comp(c)
  select case(cc)
  case('A');k=1
  case('T');k=2
  case('G');k=3
  case default;k=4
  end select
 end function
 subroutine md_advance(dt_s)
  ! Fixed 30-Hz illustrated physics. Input partitions no longer change Brownian step count.
  ! Browser catch-up is capped by the caller; rejected deltas do not mutate state.
  real(c_double),intent(in)::dt_s
  real(c_double)::remainder
  integer::i,n
  if(.not.ieee_is_finite(dt_s).or.dt_s<=0.or.dt_s>1)return
  if(.not.ready)call md_reset(2)
  remainder=md_remainder+dt_s
  n=int((remainder+1d-10)/md_step_seconds)
  remainder=max(0d0,remainder-n*md_step_seconds)
  do i=1,n
   call md_step(md_step_seconds)
  end do
  md_remainder=remainder
 end subroutine
 subroutine md_step(dt_s)
  ! Advance the molecular view by dt_s seconds of illustrated time.
  real(c_double),intent(in)::dt_s
  real(c_double)::f(3,3,nn,ns),kt,h,sg,tc
  integer::sub,nsub,s,i,b,j
  character(len=40)::st
  if(.not.ready)call md_reset(2)
  if(md_mode==2)then
   tclock=tclock+dt_s
   if(tclock>=12d0-1d-9)then
    call md_reset(2);cycle_loop=cycle_loop+1
   end if
   call profile(tclock,tc,st);temp=tc;md_stage=st
  else
   md_stage='50 C: reverse transcription RNA > cDNA';temp=50;tc=50
  end if
  nsub=max(1,min(24,int(dt_s/.0015d0)));h=.02d0
  kt=1.987d-3*(temp+273.15d0)*1.6d0
  do sub=1,nsub
   call md_forces(f)
   sg=sqrt(2*kt*h)
   do s=1,ns
    do i=1,nn
     if(.not.ex(i,s))cycle
     do b=1,3
      x(:,b,i,s)=x(:,b,i,s)+h*f(:,b,i,s)+sg*[gauss(),gauss(),gauss()]
     end do
    end do
   end do
   do j=1,nfr
    ! a released nucleotide diffuses as one rigid unit (free mononucleotide, faster than a strand)
    tc=sg*3d0;f(:,1,1,1)=tc*[gauss(),gauss(),gauss()]+[0d0,-.06d0,.05d0]
    do b=1,3
     fr(:,b,j)=fr(:,b,j)+f(:,1,1,1)
    end do
   end do
   do j=1,ndn
    dn(:,j)=dn(:,j)+sg*2*[gauss(),gauss(),gauss()]
    dn(1,j)=max(-120d0,min(120d0,dn(1,j)));dn(2,j)=max(-55d0,min(55d0,dn(2,j)));dn(3,j)=max(-90d0,min(90d0,dn(3,j)))
   end do
   if(mod(sub,2)==1)call mc_pairs(dt_s*2d0/nsub)
  end do
  call extend(dt_s)
  call fluorescence()
 end subroutine
 function probe_position(slot) result(p)
  integer,intent(in)::slot
  real(c_double)::p(3)
  integer::j
  p=x(:,3,slot,5)
  if(ex(slot,5))return
  do j=1,nfr
   if(frb(j)==slot)then
    p=fr(:,3,j);return
   end if
  end do
 end function
 subroutine fluorescence()
  real(c_double)::rp(3),rq(3),r

  if(md_mode/=2)then
   efret=0;emission=0;return
  end if
  rp=probe_position(pb)
  rq=probe_position(pa)
  r=sqrt(sum((rp-rq)**2));efret=1/(1+(r/r0f)**6);emission=1-efret;rep_free=rp
 end subroutine
 function wpos(p) result(q)
  real(c_double),intent(in)::p(3)
  real(c_double)::q(3)
  q=p*sc
 end function
 subroutine draw_nuc(s,i,col)
  integer,intent(in)::s,i
  integer(c_int32_t),intent(in)::col
  integer(c_int32_t)::bc
  integer::j
  character::c
  c=seq(i:i);if(role(s)==2)c=comp(c)
  select case(c)
  case('A');bc=rgba(232,86,86,255)
  case('T');bc=rgba(96,150,255,255)
  case('G');bc=rgba(98,214,110,255)
  case default;bc=rgba(255,214,80,255)
  end select
  if(md_mode==1.and.s==1.and.c=='T')bc=rgba(200,120,255,255)   ! RNA: uracil
  call scene_sphere(wpos(x(:,1,i,s)),2.1d0*sc,col)
  call scene_segment(wpos(x(:,1,i,s)),wpos(x(:,2,i,s)),.9d0*sc,col)
  call scene_segment(wpos(x(:,2,i,s)),wpos(x(:,3,i,s)),1.7d0*sc,bc)
  j=i+1;if(role(s)==2)j=i-1
  if(j>=1.and.j<=nn)then
   if(ex(j,s))call scene_segment(wpos(x(:,2,i,s)),wpos(x(:,1,j,s)),.9d0*sc,col)
  end if
 end subroutine
 subroutine draw_polymerase(k,s,tpl,outward)
  ! Align the 8UCU frame: active site on the newest nucleotide, axis toward the synthesized duplex.
  integer,intent(in)::k,s,tpl
  real(c_double),intent(in)::outward(3)
  real(c_double)::a1(3),u1(3),w1(3),a0(3),u0(3),w0(3),p(3),q(3),c(3)
  integer::i,lo,hi
  lo=max(1,k-4);hi=min(nn,k+4)
  a1=x(:,2,hi,tpl)-x(:,2,lo,tpl);if(role(s)==1)a1=-a1
  a1=a1/max(1d-9,sqrt(sum(a1*a1)))
  u1=outward-sum(outward*a1)*a1;u1=u1/max(1d-9,sqrt(sum(u1*u1)));w1=[a1(2)*u1(3)-a1(3)*u1(2),a1(3)*u1(1)-a1(1)*u1(3),a1(1)*u1(2)-a1(2)*u1(1)]
  a0=pol_ax;u0=pol_rad;w0=[a0(2)*u0(3)-a0(3)*u0(2),a0(3)*u0(1)-a0(1)*u0(3),a0(1)*u0(2)-a0(2)*u0(1)]
  c=x(:,3,k,s)
  do i=1,npol
   p=pol_atom(:,i)
   q=c+sum(p*a0)*a1+sum(p*u0)*u1+sum(p*w0)*w1
   call scene_sphere_mode(wpos(q),1.9d0*sc,merge(rgba(150,112,206,255),rgba(110,150,255,255),mod(i,7)<4),1)
  end do
 end subroutine
 subroutine md_draw()
  integer::s,i,j
  integer(c_int32_t)::col(ns),c
  real(c_double)::p(3),g
  if(.not.ready)call md_reset(2)
  col=[rgba(65,205,205,255),rgba(200,150,205,255),rgba(85,220,140,255),rgba(85,220,140,255),rgba(255,226,92,255)]
  if(md_mode==1)col(1)=rgba(255,140,90,255)
  call scene_clear_depth();micro_n=0
  do s=1,ns
   do i=1,nn
    if(.not.ex(i,s))cycle
    c=col(s)
    if(md_mode==2.and.((s==3.and.i>nn-lp).or.(s==4.and.i<=lp)))c=rgba(255,170,85,255)
    if(md_mode==1.and.s==3.and.i>=nn-14)c=rgba(255,170,85,255)
    select case(s)
    case(1);story_part=merge(40,41,md_mode==1)
    case(2);story_part=42
    case(3);story_part=merge(43,45,c/=col(s))
    case(4);story_part=merge(44,45,c/=col(s))
    case(5);story_part=46
    end select
    call draw_nuc(s,i,c)
   end do
  end do
  story_part=46
  do j=1,nfr
   call scene_sphere(wpos(fr(:,2,j)),2.1d0*sc,col(5));call scene_segment(wpos(fr(:,2,j)),wpos(fr(:,3,j)),1.7d0*sc,col(5))
  end do
  story_part=47
  do j=1,ndn
   p=dn(:,j)
   select case(dnb(j))
   case(1);c=rgba(232,86,86,255)
   case(2);c=rgba(96,150,255,255)
   case(3);c=rgba(98,214,110,255)
   case default;c=rgba(255,214,80,255)
   end select
   call scene_sphere(wpos(p),2.2d0*sc,c)
   call scene_segment(wpos(p),wpos(p+[3d0,1d0,-2d0]),.8d0*sc,rgba(255,170,120,255))
  end do
  if(md_mode==2)then
  story_part=48
   g=emission
   call scene_sphere(wpos(rep_free),3.6d0*sc,rgba(60+nint(160*g),110+nint(145*g),60+nint(60*g),255))
  story_part=49
   call scene_sphere(wpos(probe_position(pa)),3.6d0*sc,rgba(40,36,48,255))
  end if
  story_part=50
  if(pol1)call draw_polymerase(k1,3,1,[0d0,0d0,1d0])
  if(pol2)call draw_polymerase(k2,4,2,[0d0,0d0,-1d0])
  ! label anchors
  call add_anchor(wpos(x(:,2,8,1)),merge('RNA template (strand 1)  ','Template strand 1        ',md_mode==1))
  if(md_mode==2)call add_anchor(wpos(x(:,2,8,2)),'Template strand 2')
  if(ex(nn-2,3))call add_anchor(wpos(x(:,2,nn-2,3)),merge('DNA primer    ','Reverse primer',md_mode==1))
  if(md_mode==2.and.ex(3,4))call add_anchor(wpos(x(:,2,3,4)),'Forward primer')
  if(md_mode==2)then
   call add_anchor(wpos(rep_free),'Reporter dye')
   call add_anchor(wpos(probe_position(pa)),'Quencher dye')
  end if
  if(pol1)call add_anchor(wpos(x(:,3,k1,3)+[0d0,0d0,30d0]),'Pol alpha CA proxy: 8UCU')
  call add_anchor(wpos(dn(:,1)),'dNTPs (diffusing)')
 end subroutine
end module
