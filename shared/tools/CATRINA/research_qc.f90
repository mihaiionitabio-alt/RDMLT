! SPDX-License-Identifier: GPL-3.0-only
! Researcher-facing quality assessment of a filed run (virtual or imported). Reads raw per-cycle
! fluorescence only; it does not change the assay engine, its Cq values or the RDMLt export.
!  - Per reaction: baseline/noise, plateau, amplification factor from the log-linear phase
!    (window-of-linearity regression in the spirit of LinRegPCR; Ruijter et al. 2009), R^2,
!    second-derivative-maximum Cq as an independent Cq method, late-Cq and curve-shape flags.
!  - Per target: mean amplification factor, SD, and bias of assuming the profile efficiency.
!  - Reference genes: geNorm M and pairwise variation V(n/n+1) (Vandesompele et al. 2002).
!  - Relative quantities: efficiency-corrected multi-reference NRQ (Pfaffl 2001; Hellemans et al.
!    2007) with conditional technical error bands (fixed estimated factors; not full qBase uncertainty), next to 2^-ddCq.
!  - Controls: NTC/blank/positive, no-RT detection flags; unmatched controls cannot estimate a gDNA share, common-mode input shift.
!  - MIQE (Bustin et al. 2009) completeness checklist and a fit-for-purpose statement.
! Thresholds are conventional research rules of thumb, not validated acceptance criteria.
module research_qc
 use iso_c_binding
 use, intrinsic :: ieee_arithmetic
 use native_model, only: integer_text,real_text
 use native_io, only: work,used,add,newline,set_name,output_size,zip_entry,zip_directory
 use therapy_model
 use optical_qc
 implicit none
 integer,parameter::nfl=4096
 ! per-reaction results
 real(c_double),save::qw_base(tm),qw_sd(tm),qw_plat(tm),qw_eff(tm),qw_r2(tm),qw_cq(tm),qw_sdm(tm)
 integer,save::qw_np(tm),qw_flag(tm),qw_lo(tm),qw_hi(tm)
 logical,save::qw_amp(tm)
 ! per target (gene index 1..7)
 real(c_double),save::qt_eff(tg),qt_esd(tg),qt_plat(tg)
 integer,save::qt_n(tg)
 ! per sample x gene
 real(c_double),save::qs_m(ts,tg),qs_sd(ts,tg)
 integer,save::qs_n(ts,tg),qs_tot(ts,tg),qs_late(ts,tg)
 ! reference stability
 logical,save::q_m_valid(tg)=.false.
 integer,save::q_controls(4,tg)=0
 real(c_double),save::q_m(tg),q_v(tg)
 integer,save::q_order(tg),q_nv=0
 ! quantification
 real(c_double),save::q_nrq(ts),q_lo(ts),q_hi(ts),q_dd(ts),q_refshift(ts)
 logical,save::q_ci(ts),q_ok(ts)
 integer,save::q_verdict(ts)          ! 1 pass, 2 review, 3 fail
 ! controls
 real(c_double),save::q_ntc(tg),q_blank(tg),q_pos(tg),q_nort(tg),q_nortdelta(tg)
 ! run flags
 character(len=110),save::q_flag(nfl)
 integer,save::q_sev(nfl),q_nf=0,q_run=0,q_verdict_run=0
 ! Versioned research QC policy (r6). Every threshold used below is named here, written into the
 ! report and exported as qc_policy.json so a result can be traced to the rule set that produced it.
 character(len=*),parameter::qc_policy_id='CATRINA-RQC-1.2'
 real(c_double),parameter::late_cq=35d0,pol_eff_dev=.05d0,pol_rep_sd=.25d0,pol_rep_cq=30d0,pol_m=1d0,pol_v=.15d0
 real(c_double),parameter::pol_refshift=1.5d0,pol_plateau=.5d0,pol_eff_lo=1.6d0,pol_eff_hi=2.1d0,pol_r2=.98d0
 real(c_double),parameter::pol_outlier=.5d0,pol_effdiff=.05d0,pol_cqmethod_sd=.3d0
 ! efficiency-uncertainty-inclusive intervals, replicate outlier candidates, Cq-method agreement
 real(c_double),save::q_lo2(ts),q_hi2(ts),qt_cqm_sd(tg)
 logical,save::q_ci2(ts),qw_out(tm),qt_cqm_ok(tg)
contains
 subroutine flag(sev,s)
  integer,intent(in)::sev
  character(len=*),intent(in)::s
  if(q_nf>=nfl)return
  q_nf=q_nf+1;q_sev(q_nf)=sev;q_flag(q_nf)=s
 end subroutine
 real(c_double) function tq(df) result(t)
  ! two-sided 95% Student t quantile
  integer,intent(in)::df
  real(c_double),parameter::tab(10)=[12.706d0,4.303d0,3.182d0,2.776d0,2.571d0,2.447d0,2.365d0,2.306d0,2.262d0,2.228d0]
  if(df<1)then
   t=0
  else if(df<=10)then
   t=tab(df)
  else
   t=2.228d0
  end if
 end function
 subroutine well_curve(r,w)
  ! Baseline cycles 3-12 (or 2-6 for short runs); plateau = max - baseline; window of linearity:
  ! baseline-corrected points between max(8*noise, 0.2% plateau) and 6% of plateau, at least 3
  ! consecutive points, regression of log10(F) on cycle; amplification factor = 10^slope.
  type(therapy_run),intent(in)::r
  integer,intent(in)::w
  integer::n,k,a,b,i,m,kmax
  real(c_double)::base,sd,plat,lo,hi,sx,sy,sxx,sxy,syy,f,slope,d2,best,y0,y1,y2
  n=min(r%npnt(w),r%ncy);qw_np(w)=n;qw_amp(w)=.false.;qw_eff(w)=0;qw_r2(w)=0;qw_sdm(w)=0;qw_lo(w)=0;qw_hi(w)=0
  qw_base(w)=0;qw_sd(w)=0;qw_plat(w)=0
  qw_flag(w)=0;qw_cq(w)=r%cq(w)
  if(n>0)then
   if(abs(r%x(1,w)-1d0)>1d-8)then
    qw_flag(w)=6;return
   end if
   if(.not.all(ieee_is_finite(r%x(1:n,w))).or..not.all(ieee_is_finite(r%y(1:n,w))))then
    qw_flag(w)=5;return
   end if
   do k=2,n
    if(abs(r%x(k,w)-r%x(k-1,w)-1d0)>1d-8)then
     qw_flag(w)=6;return
    end if
   end do
  end if
  if(n<8)then
   qw_base(w)=0;qw_sd(w)=0;qw_plat(w)=0;qw_flag(w)=1;return
  end if
  a=3;b=min(12,n-3);if(n<20)then
   a=2;b=6
  end if
  base=sum(r%y(a:b,w))/(b-a+1);sd=0
  do k=a,b
   sd=sd+(r%y(k,w)-base)**2
  end do
  sd=sqrt(sd/max(1,b-a));plat=maxval(r%y(1:n,w))-base
  qw_base(w)=base;qw_sd(w)=sd;qw_plat(w)=plat
  if(plat<max(10*sd,r%p%threshold))then
   if(r%cq(w)>0)qw_flag(w)=7
   return
  end if
  qw_amp(w)=.true.
  lo=max(8*sd,.002d0*plat);hi=.06d0*plat
  ! last contiguous run of points inside [lo,hi] before the curve exceeds hi
  a=0;b=0
  do k=2,n
   f=r%y(k,w)-base
   if(f>hi)exit
   if(f>=lo)then
    if(a==0.or.k/=b+1)a=k
    b=k
   end if
  end do
  if(a>0.and.b-a+1>=3)then
   m=b-a+1;sx=0;sy=0;sxx=0;sxy=0;syy=0
   do k=a,b
    f=log10(r%y(k,w)-base);sx=sx+r%x(k,w);sy=sy+f;sxx=sxx+r%x(k,w)**2;sxy=sxy+r%x(k,w)*f;syy=syy+f*f
   end do
   slope=(m*sxy-sx*sy)/(m*sxx-sx*sx)
   qw_eff(w)=10**slope;qw_lo(w)=a;qw_hi(w)=b
   if((m*sxx-sx*sx)*(m*syy-sy*sy)>0)qw_r2(w)=(m*sxy-sx*sy)**2/((m*sxx-sx*sx)*(m*syy-sy*sy))
  else
   qw_flag(w)=2                                   ! too few points in the log-linear window
  end if
  ! second-derivative maximum with parabolic refinement
  best=-1d300;kmax=0
  do k=3,n-1
   d2=r%y(k+1,w)-2*r%y(k,w)+r%y(k-1,w)
   if(d2>best)then
    best=d2;kmax=k
   end if
  end do
  if(kmax>3.and.kmax<n-1)then
   y0=r%y(kmax,w)-2*r%y(kmax-1,w)+r%y(kmax-2,w);y1=best;y2=r%y(kmax+2,w)-2*r%y(kmax+1,w)+r%y(kmax,w)
   if(abs(y0-2*y1+y2)>1d-12)then
    qw_sdm(w)=r%x(kmax,w)+.5d0*(y0-y2)/(y0-2*y1+y2)
   else
    qw_sdm(w)=r%x(kmax,w)
   end if
  end if
  if(qw_eff(w)>0.and.(qw_eff(w)<pol_eff_lo.or.qw_eff(w)>pol_eff_hi))qw_flag(w)=3
  if(qw_r2(w)>0.and.qw_r2(w)<pol_r2)qw_flag(w)=4
  i=0
 end subroutine
 subroutine rq_analyse(r,which)
  type(therapy_run),intent(in)::r
  integer,intent(in)::which
  integer::w,g,s,n,j,k,ng,nr,i,dfmin,cnt
  real(c_double)::v,m,a,l2t,l2r,var,t,mt,mr,ref1,refs,e,used_e(tg),pm(ts),x(ts)
  logical::taken(tg),ok,ci,complete_panel(ts),global_fail
  real(c_double)::pair(tg,tg),scores(tg)
  integer::remaining,worst,first_ext
  q_nf=0;q_run=which;q_nv=0
  ng=r%p%nref+1;nr=r%p%nref
  do w=1,r%nm
   call well_curve(r,w)
  end do
  ! per target efficiency from amplified sample/positive reactions with a valid window
  qt_eff=0;qt_esd=0;qt_n=0;qt_plat=0
  do g=1,ng
   n=0;m=0;a=0
   do w=1,r%nm
    if(gene_index(r,r%target(w))/=g.or.r%role(w)==1.or.r%role(w)==2.or.r%role(w)==4)cycle
    if(qw_eff(w)<=0.or.qw_flag(w)==3.or.qw_flag(w)==4)cycle
    n=n+1;m=m+qw_eff(w);a=a+qw_plat(w)
   end do
   if(n>0)then
    qt_eff(g)=m/n;qt_plat(g)=a/n;qt_n(g)=n
    if(n>1)then
     v=0
     do w=1,r%nm
      if(gene_index(r,r%target(w))/=g.or.r%role(w)==1.or.r%role(w)==2.or.r%role(w)==4)cycle
      if(qw_eff(w)<=0.or.qw_flag(w)==3.or.qw_flag(w)==4)cycle
      v=v+(qw_eff(w)-qt_eff(g))**2
     end do
     qt_esd(g)=sqrt(v/(n-1))
    end if
   end if
   used_e(g)=qt_eff(g);if(used_e(g)<=1d0)used_e(g)=r%p%efficiency
   if(qt_n(g)>0.and.abs(qt_eff(g)-r%p%efficiency)>pol_eff_dev)call flag(2,trim(r%p%genes(g))// &
    ': measured amplification factor '//trim(real_text(qt_eff(g),3))//' differs from assumed '//trim(real_text(r%p%efficiency,3)))
   if(qt_n(g)==0)call flag(2,trim(r%p%genes(g))//': no reaction with a valid log-linear window; efficiency not estimable')
  end do
  ! low-plateau reactions relative to their target (possible inhibition / poor amplification)
  cnt=0
  do w=1,r%nm
   g=gene_index(r,r%target(w))
   if(g<1)cycle
   if(qw_amp(w).and.qt_plat(g)>0.and.qw_plat(w)<pol_plateau*qt_plat(g))cnt=cnt+1
  end do
  if(cnt>0)call flag(2,trim(integer_text(cnt))//' reaction(s) plateau below 50% of their target mean: check inhibition / pipetting')
  ! replicate groups
  qs_m=0;qs_sd=0;qs_n=0;qs_tot=0;qs_late=0
  do s=1,r%ns
   do g=1,ng
    call group_stats(r,s,g,qs_m(s,g),qs_sd(s,g),qs_n(s,g),qs_tot(s,g))
    if(.not.ieee_is_finite(qs_m(s,g)).or..not.ieee_is_finite(qs_sd(s,g)))then
     qs_n(s,g)=0;qs_m(s,g)=0;qs_sd(s,g)=0
    end if
    cnt=0
    do w=1,r%nm
     if(r%role(w)==0.and.r%si(w)==s.and.gene_index(r,r%target(w))==g.and.qw_flag(w)>0)cnt=cnt+1
    end do
    if(cnt>0)call flag(2,trim(r%samples(s))//' / '//trim(r%p%genes(g))//': raw-curve fit unavailable or flagged; inspect reaction CSV')
    do w=1,r%nm
     if(r%role(w)==0.and.r%si(w)==s.and.gene_index(r,r%target(w))==g.and.r%cq(w)>late_cq)qs_late(s,g)=qs_late(s,g)+1
    end do
    if(qs_n(s,g)>=2.and.qs_m(s,g)<pol_rep_cq.and.qs_sd(s,g)>pol_rep_sd)call flag(2,trim(r%samples(s))//' / '//trim(r%p%genes(g))// &
     ': replicate SD '//trim(real_text(qs_sd(s,g),3))//' > 0.25 cycle at Cq < 30')
    if(qs_late(s,g)>0)call flag(2,trim(r%samples(s))//' / '//trim(r%p%genes(g))//': '//trim(integer_text(qs_late(s,g)))// &
     ' replicate(s) with Cq > 35 (late-signal heuristic; establish LOD/LOQ independently)')
    if(qs_n(s,g)>0.and.qs_n(s,g)<qs_tot(s,g))call flag(2,trim(r%samples(s))//' / '//trim(r%p%genes(g))//': detected in '// &
     trim(integer_text(qs_n(s,g)))//' of '//trim(integer_text(qs_tot(s,g)))//' replicates')
   end do
  end do
  ! Replicate outlier candidates (never removed): with >=3 detected replicates, a reaction more than
  ! pol_outlier cycles from the median of its group while the others agree within pol_outlier/2.
  qw_out=.false.
  do s=1,r%ns
   do g=1,ng
    if(qs_n(s,g)<3)cycle
    cnt=0
    do w=1,r%nm
     if(r%role(w)==0.and.r%si(w)==s.and.gene_index(r,r%target(w))==g.and.r%cq(w)>0.and.ieee_is_finite(r%cq(w)))then
      cnt=cnt+1;x(cnt)=r%cq(w);pm(cnt)=w
     end if
    end do
    call outlier_screen(x,cnt,k)
    if(k>0)then
     qw_out(nint(pm(k)))=.true.
     call flag(2,trim(r%samples(s))//' / '//trim(r%p%genes(g))//': replicate outlier candidate (well '// &
      trim(integer_text(nint(pm(k))))//'); not removed - confirm from raw curve and lab record')
    end if
   end do
  end do
  ! 2^-ddCq assumes equal target/reference amplification factors (Livak and Schmittgen 2001).
  if(qt_n(1)>0)then
   do g=2,ng
    if(qt_n(g)>0.and.abs(qt_eff(1)-qt_eff(g))>pol_effdiff)call flag(2,trim(r%p%genes(1))//' vs '//trim(r%p%genes(g))// &
     ': amplification factors differ by '//trim(real_text(abs(qt_eff(1)-qt_eff(g)),3))//'; 2^-ddCq is biased, prefer efficiency-corrected NRQ')
   end do
  end if
  ! Agreement of two Cq definitions (fixed threshold vs second-derivative maximum) per gene: a large
  ! spread of their offset indicates curve-shape heterogeneity (efficiency, plateau or baseline).
  qt_cqm_sd=0;qt_cqm_ok=.false.
  do g=1,ng
   cnt=0
   do w=1,r%nm
    if(gene_index(r,r%target(w))/=g.or.r%role(w)==1.or.r%role(w)==2.or.r%role(w)==4)cycle
    if(r%cq(w)<=0.or.qw_sdm(w)<=0.or.qw_flag(w)>0.or..not.ieee_is_finite(r%cq(w)))cycle
    cnt=cnt+1;x(cnt)=r%cq(w)-qw_sdm(w)
    if(cnt>=ts)exit
   end do
   if(cnt>=3)then
    m=sum(x(1:cnt))/cnt;qt_cqm_sd(g)=sqrt(sum((x(1:cnt)-m)**2)/(cnt-1));qt_cqm_ok(g)=.true.
    if(qt_cqm_sd(g)>pol_cqmethod_sd)call flag(2,trim(r%p%genes(g))//': threshold-vs-SDM Cq offset SD '// &
     trim(real_text(qt_cqm_sd(g),3))//' cycles; curve shapes differ between reactions')
   end if
  end do
  ! geNorm-style complete-panel pairwise SD, with iterative worst-gene exclusion for ordering.
  ! Require the same complete set of >=2 samples and estimable efficiency for every reference.
  q_m=0;q_v=0;q_order=0;q_m_valid=.false.;pair=0;complete_panel=.false.
  do s=1,r%ns
   complete_panel(s)=all(qs_n(s,2:ng)>0).and.all(qt_n(2:ng)>0)
   do w=1,r%nm
    if(r%role(w)/=0.or.r%si(w)/=s)cycle
    if(gene_index(r,r%target(w))>1.and.qw_flag(w)>0)complete_panel(s)=.false.
   end do
  end do
  n=count(complete_panel(1:r%ns))
  if(nr>=2.and.n>=2)then
   do j=2,ng
    do k=j+1,ng
     cnt=0;m=0
     do s=1,r%ns
      if(.not.complete_panel(s))cycle
      cnt=cnt+1;x(cnt)=qs_m(s,j)*log(used_e(j))/log(2d0)-qs_m(s,k)*log(used_e(k))/log(2d0);m=m+x(cnt)
     end do
     m=m/n;v=sum((x(1:n)-m)**2)/(n-1);pair(j,k)=sqrt(v);pair(k,j)=pair(j,k)
    end do
    q_m(j)=sum(pair(j,2:ng))/(nr-1)
   end do
   ! Rows computed early above need all columns populated before their mean is taken.
   do j=2,ng
    q_m(j)=sum(pair(j,2:ng))/(nr-1);q_m_valid(j)=.true.
    if(q_m(j)>pol_m)call flag(2,trim(r%p%genes(j))//': reference-panel M > 1.0; investigate stability')
   end do
   taken=.false.;remaining=nr
   do while(remaining>2)
    scores=0;worst=0
    do j=2,ng
     if(taken(j))cycle
     do k=2,ng
      if(.not.taken(k))scores(j)=scores(j)+pair(j,k)/(remaining-1)
     end do
     if(worst==0)then
      worst=j
     else if(scores(j)>scores(worst))then
      worst=j
     end if
    end do
    q_order(remaining)=worst;taken(worst)=.true.;remaining=remaining-1
   end do
   i=0
   do j=2,ng
    if(taken(j))cycle
    i=i+1;q_order(i)=j
   end do
   do i=2,nr-1
    cnt=0;m=0
    do s=1,r%ns
     if(.not.complete_panel(s))cycle
     mr=0;mt=0
     do k=1,i+1
      j=q_order(k);mt=mt-qs_m(s,j)*log(used_e(j))/log(2d0)
      if(k<=i)mr=mr-qs_m(s,j)*log(used_e(j))/log(2d0)
     end do
     cnt=cnt+1;x(cnt)=mr/i-mt/(i+1);m=m+x(cnt)
    end do
    m=m/n;q_nv=q_nv+1;q_v(q_nv)=sqrt(sum((x(1:n)-m)**2)/(n-1))
   end do
  else
   call flag(2,'Reference stability not estimable: need >=2 references, >=2 complete samples and usable efficiencies')
  end if
  ! Observed control counts and earliest positive Cq: aggregation is independent of well order.
  q_ntc=0;q_blank=0;q_pos=0;q_nort=0;q_nortdelta=0;q_controls=0
  do w=1,r%nm
   g=gene_index(r,r%target(w));if(g<1)cycle
   i=r%role(w);if(i<1.or.i>4)cycle
   q_controls(i,g)=q_controls(i,g)+1
   if(i==3.and.(.not.ieee_is_finite(r%cq(w)).or.r%cq(w)<=0))call flag(3,trim(r%p%genes(g))//': a positive-control reaction was not detected')
   if(.not.ieee_is_finite(r%cq(w)).or.r%cq(w)<=0)cycle
   select case(i)
   case(1);if(q_ntc(g)<=0.or.r%cq(w)<q_ntc(g))q_ntc(g)=r%cq(w)
   case(2);if(q_blank(g)<=0.or.r%cq(w)<q_blank(g))q_blank(g)=r%cq(w)
   case(3);if(q_pos(g)<=0.or.r%cq(w)<q_pos(g))q_pos(g)=r%cq(w)
   case(4);if(q_nort(g)<=0.or.r%cq(w)<q_nort(g))q_nort(g)=r%cq(w)
   end select
  end do
  do g=1,ng
   do i=1,4
    if(r%p%mode==2.and.i==4)cycle
    if(q_controls(i,g)<r%p%controls(i))call flag(3,trim(r%p%genes(g))//': fewer observed '//trim(role_text(i))//' controls than planned')
   end do
   if(q_ntc(g)>0)call flag(3,trim(r%p%genes(g))//': NTC amplified; investigate contamination or nonspecific product')
   if(q_blank(g)>0)call flag(3,trim(r%p%genes(g))//': extraction blank amplified')
   if(r%p%mode==1.and.q_nort(g)>0)call flag(3,trim(r%p%genes(g))//': no-RT amplified; DNA/carryover possible; fraction not estimable')
  end do
  if(r%p%mode==1.and.r%p%controls(4)==0)call flag(3,'RNA assay without planned no-RT control')
  if(r%p%controls(1)==0)call flag(3,'No planned NTC: contamination cannot be excluded')
  if(r%p%controls(2)==0.or.r%p%controls(3)==0)call flag(2,'Extraction blank or positive control not planned; review design')
  global_fail=any(q_sev(1:q_nf)==3).or.r%complete/=1.or.r%integrity/=1
  ! efficiency-corrected multi-reference quantification vs sample 1, with 95% intervals
  q_nrq=0;q_lo=0;q_hi=0;q_dd=0;q_ci=.false.;q_ok=.false.;q_refshift=0;q_lo2=0;q_hi2=0;q_ci2=.false.
  do s=1,r%ns
   ok=qs_n(s,1)>0.and.qs_n(1,1)>0.and.all(qt_n(1:ng)>0).and..not.global_fail;refs=0;ref1=0;var=0;dfmin=99;ci=.true.
   do g=2,ng
    if(qs_n(s,g)==0.or.qs_n(1,g)==0)ok=.false.
   end do
   do w=1,r%nm
    if(r%role(w)==0.and.(r%si(w)==s.or.r%si(w)==1).and.qw_flag(w)>0)ok=.false.
   end do
   if(.not.ok)cycle
   l2t=log(used_e(1))/log(2d0)
   v=l2t*(qs_m(1,1)-qs_m(s,1))
   do g=2,ng
    l2r=log(used_e(g))/log(2d0);v=v-l2r*(qs_m(1,g)-qs_m(s,g))/nr
    refs=refs+qs_m(s,g)/nr;ref1=ref1+qs_m(1,g)/nr
   end do
   q_nrq(s)=2**v;q_ok(s)=.true.;q_refshift(s)=refs-ref1
   ! replicate standard errors of the means (calibrator terms only for the relative mode)
   do g=1,ng
    e=log(used_e(g))/log(2d0);if(g>1)e=e/nr
    if(qs_n(s,g)<2)then
     ci=.false.
    else
     var=var+(e*qs_sd(s,g))**2/qs_n(s,g);dfmin=min(dfmin,qs_n(s,g)-1)
    end if
    if(s/=1)then
     if(qs_n(1,g)<2)then
      ci=.false.
     else
      var=var+(e*qs_sd(1,g))**2/qs_n(1,g);dfmin=min(dfmin,qs_n(1,g)-1)
     end if
    end if
   end do
   ! Pooled extraction replicates are not independent technical observations.
   do j=1,2
    k=s;if(j==2)k=1
    first_ext=-1
    do w=1,r%nm
     if(r%role(w)/=0.or.r%si(w)/=k)cycle
     if(first_ext<0)first_ext=r%ext(w)
     if(r%ext(w)/=first_ext)ci=.false.
    end do
   end do
   if(s==1)then
    q_lo(s)=1;q_hi(s)=1;ci=.false.
   end if
   if(ci)then
    t=tq(dfmin);q_lo(s)=2**(v-t*sqrt(var));q_hi(s)=2**(v+t*sqrt(var));q_ci(s)=.true.
    ! Add first-order (delta-method) uncertainty of each estimated log2 amplification factor,
    ! SE = SD/(E ln2 sqrt(n)), weighted by its Cq difference to the calibrator. Covariance between
    ! factor and Cq estimates from the same reactions is still ignored.
    a=var;ok=.true.
    do g=1,ng
     if(qt_n(g)<2)ok=.false.
     if(.not.ok)exit
     e=1d0;if(g>1)e=-1d0/nr
     a=a+(e*(qs_m(1,g)-qs_m(s,g))*qt_esd(g)/(qt_eff(g)*log(2d0)*sqrt(real(qt_n(g),c_double))))**2
    end do
    if(ok)then
     q_lo2(s)=2**(v-t*sqrt(a));q_hi2(s)=2**(v+t*sqrt(a));q_ci2(s)=.true.
    end if
   end if
   q_dd(s)=2d0**(-((qs_m(s,1)-refs)-(qs_m(1,1)-ref1)))
   if(abs(q_refshift(s))>pol_refshift)call flag(2,trim(r%samples(s))//': mean reference Cq shifted '//trim(real_text(q_refshift(s),2))// &
    ' cycles vs '//trim(r%samples(1))//' (input amount / RNA quality / inhibition: verify)')
  end do
  ! per-sample verdicts
  q_verdict=0;q_verdict_run=1
  do s=1,r%ns
   call assess_sample(r,s,i,a,m)
   q_verdict(s)=1
   if(global_fail)q_verdict(s)=3
   if(i==3.or.i==7)q_verdict(s)=max(q_verdict(s),2)
   if(i==2.or.i==5.or.i==6.or.i==0)q_verdict(s)=3
   do g=1,ng
    if(qs_late(s,g)>0.or.(qs_n(s,g)>=2.and.qs_m(s,g)<pol_rep_cq.and.qs_sd(s,g)>pol_rep_sd))q_verdict(s)=max(q_verdict(s),2)
    if(g>1.and.q_m_valid(g).and.q_m(g)>pol_m)q_verdict(s)=max(q_verdict(s),2)
   end do
   do w=1,r%nm
    if(r%role(w)==0.and.r%si(w)==s.and.qw_flag(w)>0)q_verdict(s)=max(q_verdict(s),2)
   end do
   if(.not.q_ok(s).and.q_verdict(s)==1.and.i/=4)q_verdict(s)=2
   if(abs(q_refshift(s))>pol_refshift)q_verdict(s)=max(q_verdict(s),2)
   do w=1,r%nm
    if(r%role(w)==0.and.r%si(w)==s.and.qw_out(w))q_verdict(s)=max(q_verdict(s),2)
   end do
   if(q_verdict(s)>1)call flag(q_verdict(s),trim(r%samples(s))//': sample QC flag(s); inspect raw data, controls, references and mapping')
   q_verdict_run=max(q_verdict_run,q_verdict(s))
  end do
  if(q_nf>0)q_verdict_run=max(q_verdict_run,maxval(q_sev(1:q_nf)))
  if(r%complete/=1)then
   q_verdict_run=3;call flag(3,'Run incomplete: filed before the planned last cycle')
  end if
  call opt_evaluate(r,which)
  if(op_status==3)then
   call flag(3,'Optical spillover corroborated by single-colour and matched singleplex controls; quantification withheld')
   q_verdict_run=3;q_verdict(:r%ns)=3;q_ok(:r%ns)=.false.;q_ci(:r%ns)=.false.;q_ci2(:r%ns)=.false.
  else if(op_status==2)then
   call flag(2,trim(op_note));q_verdict_run=max(q_verdict_run,2);q_verdict(:r%ns)=max(q_verdict(:r%ns),2)
  end if
  if(q_nf==0)call flag(1,'No quality flags raised by these rules; biological interpretation still requires study design review')
 end subroutine
 function verdict_text(v) result(s)
  integer,intent(in)::v
  character(len=10)::s
  select case(v)
  case(1);s='PASS'
  case(2);s='REVIEW'
  case(3);s='FAIL'
  case default;s='-'
  end select
 end function
 function role_text(k) result(s)
  integer,intent(in)::k
  character(len=16)::s
  select case(k)
  case(1);s='NTC'
  case(2);s='extraction_blank'
  case(3);s='positive'
  case(4);s='no_RT'
  case default;s='sample'
  end select
 end function
 subroutine miqe_lines(r)
  ! MIQE essential-information checklist: what this run documents and what a study must add.
  type(therapy_run),intent(in)::r
  call add('MIQE checklist (Bustin et al. 2009) - status for this run');call newline()
  call add('  [run]    Labels/planned design present; verify actual observations against source metadata');call newline()
  if(r%p%mode==1.and.r%p%controls(4)>0)then
   call add('  [run]    Control roles checked against planned counts; inspect observed/missing control flags');call newline()
  else
   call add('  [run]    Control roles evaluated when present; not proof all required controls were acquired');call newline()
  end if
  call add('  [run]    Raw-curve availability checked separately; saved Cq alone is insufficient');call newline()
  call add('  [QC]     Exploratory fixed-window amplification factors only when usable; not validated LinRegPCR');call newline()
  call add('  [QC]     Pairwise M / iterative ordering / V when complete panel permits; no biological validation');call newline()
  call add('  [ADD]    Sample source, collection, storage and ethics; tumour content of each specimen');call newline()
  call add('  [ADD]    Extraction method, DNase treatment, RNA concentration, purity (A260/280) and integrity (RIN/RQI)');call newline()
  call add('  [ADD]    Reverse transcription: enzyme, priming, input amount, reaction conditions');call newline()
  call add('  [ADD]    Primer/probe sequences, amplicon location and length, in silico specificity, exon-junction design');call newline()
  call add('  [ADD]    Specificity evidence (melt curve / gel / sequencing) and linear dynamic range, LOD and LOQ (dilution series)');call newline()
  call add('  [ADD]    Instrument, plate, reaction volume, master mix and cycling protocol');call newline()
  if(r%virtual==1)then
   call add('  NOTE     This run is VIRTUAL: values are synthetic and only rehearse the analysis.');call newline()
  else
   call add('  NOTE     This run is IMPORTED: QC is computed from the imported raw curves; verify mapping, completion and source metadata; confirmation is not inferred here.');call newline()
  end if
 end subroutine
 subroutine applicability_lines()
  call add('Applicability (fit for purpose)');call newline()
  call add('  USE  Training in RT-qPCR design, controls and QC decisions for PRAME TCR-T research');call newline()
  call add('  USE  Planning plate layouts, replicate numbers and control schemes before wet-lab work');call newline()
  call add('  USE  Reviewing imported raw qPCR runs (RDML/RDMLt, vendor formats supported by the reader) with these QC metrics');call newline()
  call add('  USE  Generating seeded synthetic datasets to test analysis software and SOPs (fault scenarios 1-5)');call newline()
  call add('  NOT  Clinical diagnosis, PRAME status reporting, HLA typing or patient eligibility for TCR-T');call newline()
  call add('  NOT  Assay validation (needs wet-lab specificity, dynamic range, LOD/LOQ, precision and robustness studies)');call newline()
  call add('  NOT  Absolute copy numbers without calibrated standards; viable T-cell number or potency');call newline()
  call add('  NOT  Inference of peptide-HLA presentation, TCR affinity, trafficking, cytotoxicity or response from RNA level');call newline()
 end subroutine
 subroutine outlier_screen(x,n,k)
  ! Returns the index of the single most deviant value if it lies more than pol_outlier from the
  ! median of the group while all other values agree within pol_outlier/2; 0 otherwise.
  real(c_double),intent(in)::x(*)
  integer,intent(in)::n
  integer,intent(out)::k
  real(c_double)::srt(ts),med,t,mx,lo,hi
  integer::i,j
  k=0;if(n<3)return
  srt(1:n)=x(1:n)
  do i=2,n
   t=srt(i);j=i-1
   do while(j>=1)
    if(srt(j)<=t)exit
    srt(j+1)=srt(j);j=j-1
   end do
   srt(j+1)=t
  end do
  med=srt((n+1)/2);if(mod(n,2)==0)med=.5d0*(srt(n/2)+srt(n/2+1))
  mx=-1
  do i=1,n
   if(abs(x(i)-med)>mx)then
    mx=abs(x(i)-med);k=i
   end if
  end do
  if(mx<=pol_outlier)then
   k=0;return
  end if
  lo=1d300;hi=-1d300
  do i=1,n
   if(i==k)cycle
   lo=min(lo,x(i));hi=max(hi,x(i))
  end do
  if(hi-lo>pol_outlier/2)k=0
 end subroutine
 subroutine policy_json()
  call add('{"policy":"'//qc_policy_id//'","status":"research heuristics, not validated acceptance criteria",')
  call add('"lateCq":'//trim(real_text(late_cq,2))//',"maxAssumedFactorDeviation":'//trim(real_text(pol_eff_dev,3))//',')
  call add('"replicateSD":{"max":'//trim(real_text(pol_rep_sd,3))//',"belowCq":'//trim(real_text(pol_rep_cq,1))//'},')
  call add('"referenceM":'//trim(real_text(pol_m,2))//',"pairwiseV":'//trim(real_text(pol_v,3))//',"referenceShiftCycles":'//trim(real_text(pol_refshift,2))//',')
  call add('"plateauFraction":'//trim(real_text(pol_plateau,2))//',"factorRange":['//trim(real_text(pol_eff_lo,2))//','//trim(real_text(pol_eff_hi,2))//'],')
  call add('"minR2":'//trim(real_text(pol_r2,3))//',"outlierCycles":'//trim(real_text(pol_outlier,2))//',"targetReferenceFactorDifference":'// &
   trim(real_text(pol_effdiff,3))//',"cqMethodOffsetSD":'//trim(real_text(pol_cqmethod_sd,2))//',')
  call add('"window":{"baselineCycles":"3-12 (2-6 if fewer than 20 cycles)","lower":"max(8 x noise SD, 0.2% plateau)","upper":"6% plateau","minPoints":3},')
  call add('"controls":"NTC/blank amplification FAIL; undetected positive FAIL; no-RT amplification FAIL; missing planned control FAIL",')
  call add('"intervals":"t (two-sided 95%), replicate SD; second interval adds delta-method factor uncertainty"}')
 end subroutine
 function qnum(v,available,places) result(out)
  real(c_double),intent(in)::v
  logical,intent(in)::available
  integer,intent(in)::places
  character(len=40)::out
  out=''
  if(available.and.ieee_is_finite(v))out=real_text(v,places)
 end function
 function qcsv(s) result(out)
  character(len=*),intent(in)::s
  character(len=2*len(s)+2)::out
  integer::i,j
  out='';out(1:1)='"';j=1
  do i=1,len_trim(s)
   j=j+1;out(j:j)=s(i:i)
   if(s(i:i)=='"')then
    j=j+1;out(j:j)='"'
   end if
  end do
  out(j+1:j+1)='"'
 end function
 subroutine rq_export(which)
  ! ZIP: qc_report.txt, qc_reactions.csv, qc_targets.csv, qc_samples.csv
  integer,intent(in)::which
  character(len=24)::names(7)
  integer::offsets(7),sizes(7),w,g,s,i
  integer(c_int64_t)::crcs(7)
  ! Single-threaded browser scratch. Fully assigned before use.
  type(therapy_run),save::r
  if(which<1.or.which>hn)return
  r=hist(which);call rq_analyse(r,which)
  names=[character(len=24)::'qc_report.txt','qc_reactions.csv','qc_targets.csv','qc_samples.csv','qc_policy.json','optical-results.json','optical-controls.csv']
  output_size=0
  used=0
  call add('MISSY CATRINA - research QC report, run '//trim(integer_text(r%serial))//' ('//merge('virtual ','imported',r%virtual==1)//')');call newline()
  call add('Source: '//trim(r%source));call newline()
  call add('Profile: '//trim(profile_names(r%p%catalog))//'; cycles '//trim(integer_text(r%p%cycles))//'; threshold '// &
   trim(real_text(r%p%threshold,3))//'; assumed amplification factor '//trim(real_text(r%p%efficiency,3)));call newline()
  call add('Planned controls per gene: NTC '//trim(integer_text(r%p%controls(1)))//', blank '//trim(integer_text(r%p%controls(2)))//', positive '//trim(integer_text(r%p%controls(3)))//', no-RT '//trim(integer_text(r%p%controls(4))));call newline()
  call add('QC policy: '//qc_policy_id//' (thresholds in qc_policy.json)');call newline()
  call add('Run verdict: '//trim(verdict_text(q_verdict_run))//' (rules of thumb; not validated acceptance criteria)');call newline();call newline()
  call add('Optical QC: '//trim(opt_verdict())//' / '//trim(op_setid));call newline()
  call add(trim(op_note));call newline()
  call add('Matched singleplex readings assessed: '//trim(integer_text(op_assessed))//'; corroborating readings: '//trim(integer_text(op_supported))//'; independent wells: '//trim(integer_text(op_wells)));call newline()
  call add('Candidate multiplex readings: '//trim(integer_text(op_eligible))//'; unusable plateaus: '//trim(integer_text(op_unusable)));call newline()
  call add('Layout: '//trim(integer_text(tube_count(r%p)))//' configured tubes per replicate; see per-assay assignments.');call newline()
  do g=1,r%p%nref+1
   call add('   '//trim(r%p%genes(g))//' -> '//trim(r%p%channels(g))//' / W'//trim(integer_text(r%p%tube(g))));call newline()
  end do
  call add('Competition shift is an illustrative, uncalibrated assumption; it applies only to genes sharing a configured tube.');call newline()
  call add('Attached single-colour and matched singleplex controls screen for residual spillover. This does not validate instrument calibration or apply compensation.');call newline()
  call add('Synthetic injection metadata is in RDMLt provenance; it is not used to assign the QC verdict. Compare single-colour and matched singleplex controls for spillover.');call newline()
  call add('Quantification: relative to sample 1 in RNA and DNA modes. The DNA review page can also show vector copies/ug gDNA');call newline()
  call add('only from a user-entered standard curve (as in Wermke 2025: lentiviral Psi qPCR, LOD 40 copies/ug gDNA).');call newline()
  call add('Conditional intervals: technical Cq variance only; fixed estimated efficiencies, no biological/efficiency uncertainty.');call newline()
  call add('Intervals with efficiency: add delta-method uncertainty of each estimated factor; factor/Cq covariance still ignored.');call newline()
  call add('Intervals withheld for pooled extractions; calibrator self-ratio is exactly 1.');call newline()
  call add('No-RT controls are not paired to samples here: gDNA fraction and non-detection bounds are unavailable.');call newline()
  call add('Reaction flags: 1 insufficient raw points; 2 no fit window; 3 implausible factor; 4 low R2; 5 non-finite; 6 irregular cycles; 7 Cq/curve mismatch.');call newline()
  call add('Flags');call newline()
  do i=1,q_nf
   call add('  '//trim(verdict_text(q_sev(i)))//'  '//trim(q_flag(i)));call newline()
  end do
  call newline();call add('Reference stability (Full-panel pairwise M; iterative exclusion ordering; exploratory thresholds)');call newline()
  do g=2,r%p%nref+1
   call add('  '//trim(r%p%genes(g))//'  M = '//trim(qnum(q_m(g),q_m_valid(g),3)));call newline()
  end do
  do i=1,q_nv
   call add('  V'//trim(integer_text(i+1))//'/'//trim(integer_text(i+2))//' = '//trim(real_text(q_v(i),3))//' (0.15 is a heuristic, not a validation decision)');call newline()
  end do
  call newline();call miqe_lines(r);call newline();call applicability_lines()
  call add('Methods: Exploratory fixed-window log-linear window (Ruijter 2009); geNorm (Vandesompele 2002); NRQ (Hellemans 2007); MIQE (Bustin 2009).');call newline()
  call zip_entry(trim(names(1)),offsets(1),crcs(1),sizes(1))
  used=0
  call add('reading,plate_well,channel,tube,sample,role,target,extract,replicate,cq_threshold,cq_sdm,baseline,noise_sd,plateau,amplified,amp_factor,r2,window_first,window_last,flag,replicate_outlier_candidate');call newline()
  do w=1,r%nm
   g=gene_index(r,r%target(w))
   call add(trim(integer_text(w))//','//trim(integer_text(r%well(w)))//','//trim(qcsv(r%channel(w)))//','//trim(integer_text(merge(r%p%tube(max(1,g)),0,g>0.and.r%virtual==1)))//','//trim(qcsv(r%sample(w)))//','//trim(role_text(r%role(w)))//','//trim(qcsv(r%target(w)))//','// &
    trim(integer_text(r%ext(w)))//','//trim(integer_text(r%repn(w)))//','//trim(qnum(r%cq(w),ieee_is_finite(r%cq(w)).and.r%cq(w)>0,3))//','//trim(qnum(qw_sdm(w),qw_sdm(w)>0,3))//','// &
    trim(qnum(qw_base(w),qw_np(w)>=8.and.qw_flag(w)/=5.and.qw_flag(w)/=6,2))//','//trim(qnum(qw_sd(w),qw_np(w)>=8.and.qw_flag(w)/=5.and.qw_flag(w)/=6,3))//','//trim(qnum(qw_plat(w),qw_np(w)>=8.and.qw_flag(w)/=5.and.qw_flag(w)/=6,1))//','// &
    merge('yes','no ',qw_amp(w))//','//trim(qnum(qw_eff(w),qw_lo(w)>0,4))//','//trim(qnum(qw_r2(w),qw_lo(w)>0,4))//','// &
    trim(integer_text(qw_lo(w)))//','//trim(integer_text(qw_hi(w)))//','//trim(integer_text(qw_flag(w)))//','//merge('yes','no ',qw_out(w)))
   call newline()
  end do
  call zip_entry(trim(names(2)),offsets(2),crcs(2),sizes(2))
  used=0
  call add('target,role,n_reactions,mean_amp_factor,sd_amp_factor,assumed_amp_factor,panel_M,observed_ntc,observed_blank,observed_positive,observed_noRT,ntc_cq,blank_cq,positive_cq,noRT_cq,noRT_deltaCq_unavailable,cq_method_offset_sd');call newline()
  do g=1,r%p%nref+1
   call add(trim(qcsv(r%p%genes(g)))//','//merge('target   ','reference',g==1)//','//trim(integer_text(qt_n(g)))//','//trim(qnum(qt_eff(g),qt_n(g)>0,4))//','// &
    trim(qnum(qt_esd(g),qt_n(g)>1,4))//','//trim(real_text(r%p%efficiency,4))//','//trim(qnum(q_m(g),q_m_valid(g),4))//','// &
    trim(integer_text(q_controls(1,g)))//','//trim(integer_text(q_controls(2,g)))//','//trim(integer_text(q_controls(3,g)))//','//trim(integer_text(q_controls(4,g)))//','//trim(qnum(q_ntc(g),q_ntc(g)>0,3))//','// &
    trim(qnum(q_blank(g),q_blank(g)>0,3))//','//trim(qnum(q_pos(g),q_pos(g)>0,3))//','//trim(qnum(q_nort(g),q_nort(g)>0,3))//','// &
    ','//trim(qnum(qt_cqm_sd(g),qt_cqm_ok(g),3)))
   call newline()
  end do
  call zip_entry(trim(names(3)),offsets(3),crcs(3),sizes(3))
  used=0
  call add('sample,verdict,nrq_available,interval_available,target_mean_cq,target_sd,target_detected,target_total,ref_shift_vs_calibrator,nrq_relative_to_sample1,conditional_interval_low,conditional_interval_high,ddcq_base2,interval_with_efficiency_available,interval_with_efficiency_low,interval_with_efficiency_high');call newline()
  do s=1,r%ns
   call add(trim(qcsv(r%samples(s)))//','//trim(verdict_text(q_verdict(s)))//','//merge('yes','no ',q_ok(s))//','//merge('yes','no ',q_ci(s))//','//trim(qnum(qs_m(s,1),qs_n(s,1)>0,3))//','//trim(qnum(qs_sd(s,1),qs_n(s,1)>1,3))//','// &
    trim(integer_text(qs_n(s,1)))//','//trim(integer_text(qs_tot(s,1)))//','//trim(qnum(q_refshift(s),q_ok(s),3))//','// &
    trim(qnum(q_nrq(s),q_ok(s),5))//','//trim(qnum(q_lo(s),q_ci(s),5))//','//trim(qnum(q_hi(s),q_ci(s),5))//','//trim(qnum(q_dd(s),q_ok(s),5))//','// &
    merge('yes','no ',q_ci2(s))//','//trim(qnum(q_lo2(s),q_ci2(s),5))//','//trim(qnum(q_hi2(s),q_ci2(s),5)))
   call newline()
  end do
  call zip_entry(trim(names(4)),offsets(4),crcs(4),sizes(4))
  used=0;call policy_json();call zip_entry(trim(names(5)),offsets(5),crcs(5),sizes(5))
  call opt_json(r,which);call zip_entry(trim(names(6)),offsets(6),crcs(6),sizes(6))
  call opt_csv_output(which);call zip_entry(trim(names(7)),offsets(7),crcs(7),sizes(7))
  call zip_directory(names,offsets,crcs,sizes,7)
  call set_name('MISSY_CATRINA_PRAME_run_'//trim(integer_text(r%serial))//'_research_QC.zip')
  tmessage='Research QC report exported (text + CSV). Rules of thumb; not validated acceptance criteria.'
 end subroutine
end module
