! SPDX-License-Identifier: GPL-3.0-only
! Research-only molecular assay engine. No eligibility or therapeutic-response decisions.
module therapy_model
 use iso_fortran_env, only: real64,int64
 use iso_c_binding
 use, intrinsic :: ieee_arithmetic
 use native_model, only: integer_text,real_text
 implicit none
 integer,parameter::tm=1024,tc=120,th=8,tg=7,ts=384,np=3
 type therapy_profile
  integer::catalog=1,mode=1,nref=3,samples=3,extracts=1,reps=3,cycles=45,batches=1,seed=101
  integer::controls(4)=[1,1,1,1],fault=0,minrep=2
  real(c_double)::targetcq=26,refcq=23,efficiency=1.95d0,threshold=150,rt_yield=.8d0,rep_sd=.5d0,speed=100,copyfactor=0
  ! r7: entered standard curve for absolute vector-copy quantification (DNA mode). Values are user assumptions.
  real(c_double)::std_m=-3.32d0,std_b=38d0,dna_ng=100d0
  character(len=24)::genes(7)=[character(len=24)::'PRAME','RPLP0','OAZ1','RPL37A','','','']
  ! r7: pseudonymised patient or sample CODES (never names). Empty entries fall back to S1..Sn.
  character(len=24)::scodes(12)=''
  ! r7: optical channel (dye) per gene and the reaction layout. plex=1 one gene per well
  ! (singleplex); plex=2 all genes of a sample measured in one well, one dye each (multiplex).
  ! plex_shift is an assumed competition penalty in cycles applied in multiplex to the later
  ! target when an earlier gene shares the same well; 0 disables it.
  character(len=8)::channels(7)=[character(len=8)::'FAM','VIC','ROX','Cy5','ATTO700','TexasRed','JOE']
  integer::cross_enabled=0
  character(len=8)::cross_channels(tg)=''
  real(c_double)::cross_matrix(tg,tg)=0
  integer::plex=1
  ! r16: which reaction tube each gene is amplified in. Genes sharing a tube are one multiplex
  ! reaction and must each sit on a different optical filter. Singleplex = one gene per tube.
  ! Default singleplex: one assay per tube. Multiplex is an explicit user choice.
  integer::tube(7)=[1,2,3,4,5,6,7]
  ! r7: plate format actually used for the layout - 96 (8x12) or 384 (16x24) wells
  integer::plate=96
  real(c_double)::plex_shift=0.2d0
  ! Planning-only volumes: oligo stock/final concentrations in uM; volumes in uL.
  ! Values are editable teaching assumptions, not a validated PRAME assay recipe.
  real(c_double)::rx_volume=20d0,template_ul=2d0,mix_stock_x=2d0,excess_pct=10d0,dead_ul=0d0
  ! r17: the thermal cycling protocol, after the MISSY R2 F90 thermal pages. These describe
  ! the protocol the run is meant to represent and are exported as RDML
  ! thermalCyclingConditions. They are documentation and run-time arithmetic: the synthetic
  ! kinetics do not read them, so changing a temperature does not move a Cq.
  real(c_double)::rt_c=50d0,rt_s=900d0,act_c=95d0,act_s=600d0
  real(c_double)::den_c=95d0,den_s=15d0,ann_c=60d0,ann_s=60d0,ramp_c_s=3d0,lid_c=105d0
  real(c_double)::oligo_stock(3,7)=10d0
  real(c_double)::oligo_final(3,7)=reshape([ &
   .4d0,.4d0,.2d0,.4d0,.4d0,.2d0,.4d0,.4d0,.2d0,.4d0,.4d0,.2d0, &
   .4d0,.4d0,.2d0,.4d0,.4d0,.2d0,.4d0,.4d0,.2d0],[3,7])
 end type
 type therapy_run
  type(therapy_profile)::p
  integer::nm=0,ncy=0,serial=0,virtual=1,complete=0,ns=0
  ! Recorded injection model, independent of a subsequently selected profile label.
  integer::fault_version=0,applied_fault=0,simulation_seed=0
  integer::cross_applied=0
  character(len=8)::cross_names(tg)=''
  real(c_double)::cross_coeff(tg,tg)=0
  integer::role(tm)=0,si(tm)=0,ext(tm)=0,physical(tm)=0,npnt(tm)=0,integrity=1
  ! r7: physical reaction well and the optical channel each reading comes from
  integer::well(tm)=0
  ! r7: replicate index of each reading within its sample and extraction
  integer::repn(tm)=0
  character(len=8)::channel(tm)=''
  real(c_double)::x(tc,tm)=0,y(tc,tm)=0,cq(tm)=0,storedcq(tm)=0
  character(len=24)::target(tm)=''
  ! One exact RDML target role per measurement. Empty means unresolved.
  character(len=3)::source_type(tm)=''
  logical::role_assigned(tm)=.false.
  character(len=64)::sample(tm)='',samples(ts)=''
  character(len=160)::source=''
  character(len=64)::sourcehash=''
  character(len=24)::format='virtual'
 end type
 type(therapy_profile),save::tp
 type(therapy_run),save::tr,hist(th)
 logical,save::capacity_notice=.false.
 integer,save::hn=0,chosen=0,left_runs=0,step_cycle=0,review_sample=1
 logical,save::active=.false.
 real(c_double),save::clock_ms=0,rng=101
 character(len=180),save::tmessage='Research preview. Virtual molecular measurements; no clinical interpretation.'
 character(len=48),parameter::profile_names(np)=[character(len=48)::'PRAME target expression / RNA','PRAME-specific TCR tracking / DNA','PRAME-specific TCR tracking / RNA']
 character(len=24),parameter::profile_targets(np)=[character(len=24)::'PRAME','LV_PSI','PRAME_TCR_RNA']
 character(len=24),parameter::wermke_genes(4)=[character(len=24)::'PRAME','RPLP0','OAZ1','RPL37A']
 type wermke_assessment
  logical::available=.false.
  real(c_double)::reference_mean=0,delta_ct=0
  character(len=24)::affected_assay=''
 end type
 private :: assess_configured_sample, wermke_panel_issue, group_passes
 ! Wermke et al. 2025 (10.1038/s41591-025-03650-6): PRAME DeltaCt vs mean(RPLP0,OAZ1,RPL37A), screening cut-off 4.75;
 ! IMA203 T cells quantified by qPCR of the lentiviral Psi sequence, vector copies per ug gDNA, LOD 40 copies/ug.
 real(c_double),parameter::lit_dct_cutoff=4.75d0,lit_lod_ug=40d0
contains
 function fault_name(k) result(t)
  integer,intent(in)::k
  character(len=52)::t
  character(len=52),parameter::ts(0:16)=[character(len=52):: &
   'No fault - nominal run', &
   'Template loss in the samples', &
   'Inhibition in the samples', &
   'Reference gene drifting with sample index', &
   'NTC amplification', &
   'No-RT control amplification', &
   'Probe degraded on the target channel', &
   'Low amplification efficiency, every assay', &
   'Inhibition carried by one extraction', &
   'Pipetting error in one replicate', &
   'Optical channel loss on the target filter', &
   'Baseline drift', &
   'Reference gene instability', &
   'Late NTC contamination', &
   'Extraction blank contamination', &
   'Evaporation or a poor seal', &
   'Crosstalk between assays sharing a tube']
  t=ts(max(0,min(16,k)))
 end function
 function fault_mechanism(k) result(t)
  integer,intent(in)::k
  character(len=120)::t
  character(len=120),parameter::ts(0:16)=[character(len=120):: &
   'Nothing is perturbed. Use this run as the comparison for every scenario below.', &
   'Less template reaches the reaction than the design assumes.', &
   'A carry-over inhibitor slows the early cycles in the sample wells.', &
   'One reference assay drifts across the sample series instead of holding steady.', &
   'Product or template has reached the no-template control.', &
   'Signal appears without reverse transcription: DNA, carry-over or nonspecific product.', &
   'The hydrolysis probe has lost reporter, so less signal is released per copy.', &
   'The chemistry amplifies below the efficiency the design assumes.', &
   'One extraction of every sample carries inhibitor; the others do not.', &
   'One replicate of every sample received the wrong volume.', &
   'All reporters using the target optical channel lose their amplification signal; baseline noise remains.', &
   'The baseline climbs through the run instead of staying flat.', &
   'The reference assay is not stable across the plate.', &
   'Low-level contamination reaches the no-template control late in the run.', &
   'The extraction blank picked up material during extraction.', &
   'Volume is lost from the wells during cycling.', &
   'Two assays in one tube are reported partly on each other''s filter.']
  t=ts(max(0,min(16,k)))
 end function
 function fault_signature(k) result(t)
  integer,intent(in)::k
  character(len=120)::t
  character(len=120),parameter::ts(0:16)=[character(len=120):: &
   'Curves sit where the design puts them; controls are clean.', &
   'Every sample curve shifts about three cycles later; the controls stay clean.', &
   'Samples shift about two cycles later and scatter more than usual.', &
   'The reference Cq climbs with the sample number, so the normalisation is wrong, not the target.', &
   'The NTC crosses the threshold around cycle 30. Nothing on the plate can be interpreted.', &
   'The no-RT control crosses around cycle 27, so a positive target may not be RNA at all.', &
   'The target plateau falls to about 40 per cent with only a small Cq shift.', &
   'Every curve is shallower and crosses later; replicate spread stays normal.', &
   'Half the extractions of every sample are late; the other half are not.', &
   'One replicate of each sample sits apart from its own group.', &
   'The affected channel is flat in all tubes, including positive controls and any reference on that channel.', &
   'Every trace rises steadily from cycle one, so the baseline fit and the threshold move.', &
   'Reference replicates scatter widely, which drags the normalised result with them.', &
   'The NTC crosses near cycle 34, late but real.', &
   'The extraction blank crosses near cycle 31 while the NTC stays clean.', &
   'Plateaus fall and the whole plate shifts about a cycle later, with more scatter.', &
   'Each multiplex trace receives 10% of each tube-mate signal; Cq can shift earlier. Singleplex is unchanged.']
  t=ts(max(0,min(16,k)))
 end function
 function fault_control(k) result(t)
  integer,intent(in)::k
  character(len=84)::t
  character(len=84),parameter::ts(0:16)=[character(len=84):: &
   'Nothing to catch', &
   'Reference genes: the target and the references move together', &
   'Reference genes and replicate spread', &
   'Reference stability across the sample series', &
   'NTC', &
   'No-RT control', &
   'Plateau height against the positive control', &
   'Efficiency in the research QC pass', &
   'Extraction-to-extraction agreement', &
   'Replicate SD against the maximum in the design', &
   'Positive control on the same channel', &
   'Baseline window in the research QC pass', &
   'Reference SD in the research QC pass', &
   'NTC', &
   'Extraction blank', &
   'Positive control plateau and replicate SD', &
   'The same assay run singleplex']
  t=ts(max(0,min(16,k)))
 end function
 logical function fault_affects(r,w) result(yes)
  type(therapy_run),intent(in)::r
  integer,intent(in)::w
  integer::g,d
  yes=.false.
  if(r%virtual/=1.or.(r%fault_version/=2.and.r%fault_version/=3).or.w<1.or.w>r%nm)return
  g=reaction_gene(r,w)
  select case(r%applied_fault)
  case(1:2);yes=r%role(w)==0
  case(3);yes=r%role(w)==0.and.g==2
  case(4,13);yes=r%role(w)==1
  case(5);yes=r%role(w)==4
  case(6);yes=g==1
  case(7,11,15);yes=.true.
  case(8);yes=r%role(w)==0.and.r%ext(w)==2
  case(9);yes=r%role(w)==0.and.mod(r%repn(w)-1,max(1,r%p%reps))==2
  case(10);yes=upper(r%channel(w))==upper(r%p%channels(1))
  case(12);yes=g>1.and.r%role(w)==0
  case(14);yes=r%role(w)==2
  case(16)
   if(r%cross_applied==1)then
    do d=1,r%nm
     if(d/=w.and.r%well(d)==r%well(w))then
      if(cross_fraction(r,d,w)>0)yes=.true.
     end if
    end do
   else
    if(g>0)yes=shares_tube(r%p,g)
   end if
  end select
 end function
 subroutine apply_crosstalk(r)
  type(therapy_run),intent(inout)::r
  real(c_double),allocatable::source(:,:)
  integer::w,d
  allocate(source(tc,r%nm));source=r%y(:,:r%nm)
  do w=1,r%nm
   do d=1,r%nm
    if(d==w.or.r%well(d)/=r%well(w))cycle
    if(upper(r%channel(d))==upper(r%channel(w)))cycle
    r%y(:,w)=r%y(:,w)+cross_fraction(r,d,w)*(source(:,d)-50d0)
   end do
  end do
  r%y(:,:r%nm)=max(0d0,r%y(:,:r%nm))
  deallocate(source)
 end subroutine
 integer function cross_n(p) result(n)
  type(therapy_profile),intent(in)::p
  n=count(p%cross_channels/='')
 end function
 logical function cross_ok(p) result(ok)
  type(therapy_profile),intent(in)::p
  integer::i,j,n
  ok=.false.;n=cross_n(p)
  if(p%cross_enabled<0.or.p%cross_enabled>1)return
  if(p%cross_enabled==1.and.n<1)return
  if(any(.not.ieee_is_finite(p%cross_matrix)).or.any(p%cross_matrix<0).or.any(p%cross_matrix>1))return
  do i=1,tg
   if(abs(p%cross_matrix(i,i))>0)return
   if(i<=n)then
    if(.not.identifier(p%cross_channels(i)))return
    do j=1,i-1
     if(upper(p%cross_channels(i))==upper(p%cross_channels(j)))return
    end do
   else
    if(p%cross_channels(i)/=''.or.any(abs(p%cross_matrix(i,:))>0).or.any(abs(p%cross_matrix(:,i))>0))return
   end if
  end do
  ok=.true.
 end function
 subroutine sync_crosstalk(p)
  type(therapy_profile),intent(inout)::p
  type(therapy_profile)::old
  integer::i,j,d,c,n
  old=p;p%cross_channels='';p%cross_matrix=0;n=0
  do i=1,p%nref+1
   if(any(p%cross_channels==upper(p%channels(i))))cycle
   n=n+1;p%cross_channels(n)=upper(p%channels(i))
  end do
  do i=1,n
   do j=1,n
    do d=1,tg
     do c=1,tg
      if(upper(old%cross_channels(d))==p%cross_channels(i).and.upper(old%cross_channels(c))==p%cross_channels(j))p%cross_matrix(i,j)=old%cross_matrix(d,c)
     end do
    end do
   end do
  end do
 end subroutine
 real(c_double) function cross_fraction(r,d,w) result(v)
  type(therapy_run),intent(in)::r
  integer,intent(in)::d,w
  integer::i,j
  v=0
  if(d==w.or.r%well(d)/=r%well(w).or.upper(r%channel(d))==upper(r%channel(w)))return
  if(r%cross_applied==0)then
   if(r%applied_fault==16)v=.1d0
   return
  end if
  do i=1,tg
   do j=1,tg
    if(upper(r%channel(d))==upper(r%cross_names(i)).and.upper(r%channel(w))==upper(r%cross_names(j)))v=r%cross_coeff(i,j)
   end do
  end do
 end function
 ! Optional synthetic identifiers only. No scientific RNG calls; imported/user codes are preserved.
 function heritage_name(seedcode,sampleindex) result(t)
  integer,intent(in)::seedcode,sampleindex
  character(len=12)::t
  character(len=12),parameter::pool(12)=[character(len=12)::'Nicoara','Vlaicu','Neagoe','Basarab','Seneslau','Manole','Olari','Arges','Clara','Radu','Vicina','Rotunda']
  t=pool(1+modulo(modulo(seedcode,12)+5*(sampleindex-1),12))
 end function
 function upper(s) result(o)
  character(len=*),intent(in)::s
  character(len=len(s))::o
  integer::i,k
  o=trim(adjustl(s))
  do i=1,len_trim(o)
   k=iachar(o(i:i));if(k>=97.and.k<=122)o(i:i)=achar(k-32)
  end do
 end function
 logical function identifier(s)
  character(len=*),intent(in)::s
  integer::i,k
  identifier=.false.;if(len_trim(s)==0.or.len_trim(s)>24)return
  do i=1,len_trim(s)
   k=iachar(s(i:i))
   if(.not.((k>=65.and.k<=90).or.(k>=97.and.k<=122).or.(k>=48.and.k<=57).or.index('_-.',s(i:i))>0))return
  end do
  identifier=.true.
 end function
 subroutine choose_profile(n)
  integer,intent(in)::n
  if(active.or.n<1.or.n>np)return
  tp%tube=[1,2,3,4,5,6,7];tp%plex=1
  tp%catalog=n;tp%genes='';tp%genes(1)=profile_targets(n);tp%nref=3;tp%mode=1
  tp%genes(2:4)=wermke_genes(2:4);tp%controls=[1,1,1,1]
  if(n==2)then
   tp%mode=2;tp%nref=1;tp%genes(2)='RPP30';tp%genes(3:7)='';tp%controls(4)=0
  end if
  tp%copyfactor=0;tmessage='PRAME TCR-T research. DNA mode default target: lentiviral Psi vector sequence (editable placeholder).'
 end subroutine
 ! r7: enumerates the reaction layout in the same order that start_therapy fills it, so that the
 ! plate map drawn before a run is the plate that the run actually produces.
 subroutine layout_entry(p,k,role,si,rep,gene,wellno,ok)
  type(therapy_profile),intent(in)::p
  integer,intent(in)::k
  integer,intent(out)::role,si,rep,gene,wellno
  logical,intent(out)::ok
  integer::i,s,e,r,g,j,pw,nt
  ok=.false.;role=0;si=0;rep=0;gene=0;wellno=0;i=0;pw=0
  nt=tube_count(p)
  do s=1,p%samples
   do e=1,p%extracts
    do r=1,p%reps
     do g=1,p%nref+1
      i=i+1
      if(i==k)then
       role=0;si=s;rep=(e-1)*p%reps+r;gene=g;wellno=pw+tube_rank(p,g);ok=.true.;return
      end if
     end do
     pw=pw+nt
    end do
   end do
  end do
  do j=1,4
   do r=1,p%controls(j)
    do g=1,p%nref+1
     i=i+1
     if(i==k)then
      role=j;si=0;rep=r;gene=g;wellno=pw+tube_rank(p,g);ok=.true.;return
     end if
    end do
    pw=pw+nt
   end do
  end do
 end subroutine
 ! r16: distinct reaction tubes per replicate, and the position of a gene's tube among them.
 logical function shares_tube(p,g) result(v)
  type(therapy_profile),intent(in)::p
  integer,intent(in)::g
  integer::h
  v=.false.
  do h=1,p%nref+1
   if(h/=g.and.p%tube(h)==p%tube(g))v=.true.
  end do
 end function
 integer function tube_count(p) result(n)
  type(therapy_profile),intent(in)::p
  integer::g,h
  logical::seen
  n=0
  do g=1,p%nref+1
   seen=.false.
   do h=1,g-1
    if(p%tube(h)==p%tube(g))seen=.true.
   end do
   if(.not.seen)n=n+1
  end do
  if(n<1)n=1
 end function
 integer function tube_rank(p,g) result(n)
  type(therapy_profile),intent(in)::p
  integer,intent(in)::g
  integer::i
  n=0
  if(g<1.or.g>p%nref+1)return
  ! Physical well positions use ascending occupied tube IDs, independent of gene order.
  do i=1,p%tube(g)
   if(any(p%tube(1:p%nref+1)==i))n=n+1
  end do
 end function
 integer function tube_id(p,rank) result(t)
  type(therapy_profile),intent(in)::p
  integer,intent(in)::rank
  integer::i,n
  t=0;n=0
  do i=1,7
   if(.not.any(p%tube(1:p%nref+1)==i))cycle
   n=n+1
   if(n==rank)then
    t=i;return
   end if
  end do
 end function
 ! r17: the protocol is checked for physically sensible values; it never changes a Cq.
 logical function cycling_fields_ok(p) result(ok)
  type(therapy_profile),intent(in)::p
  real(c_double)::v(10)
  ok=.false.
  v=[p%rt_c,p%rt_s,p%act_c,p%act_s,p%den_c,p%den_s,p%ann_c,p%ann_s,p%ramp_c_s,p%lid_c]
  if(any(.not.ieee_is_finite(v)))return
  if(p%rt_c<20.or.p%rt_c>70.or.p%act_c<80.or.p%act_c>105)return
  if(p%den_c<80.or.p%den_c>105.or.p%ann_c<40.or.p%ann_c>p%den_c)return
  if(p%lid_c<80.or.p%lid_c>120.or.p%ramp_c_s<.01d0.or.p%ramp_c_s>20)return
  if(p%rt_s<0.or.p%rt_s>7200.or.p%act_s<0.or.p%act_s>7200)return
  if(p%den_s<1.or.p%den_s>600.or.p%ann_s<1.or.p%ann_s>600)return
  if(any(abs(v([2,4,6,8])-anint(v([2,4,6,8])))>0))return
  ok=.true.
 end function
 ! Protocol run time in seconds: the held steps plus the ramps between them.
 real(c_double) function protocol_seconds(p) result(t)
  type(therapy_profile),intent(in)::p
  real(c_double)::last
  logical::previous
  t=0;last=0;previous=.false.
  if(.not.cycling_fields_ok(p))return
  ! Ambient-to-first-stage and lid preheating are unknown and excluded.
  if(p%mode==1.and.p%rt_s>0)then
   t=p%rt_s;last=p%rt_c;previous=.true.
  end if
  if(p%act_s>0)then
   if(previous)t=t+abs(p%act_c-last)/p%ramp_c_s
   t=t+p%act_s;last=p%act_c;previous=.true.
  end if
  if(previous)t=t+abs(p%den_c-last)/p%ramp_c_s
  t=t+p%cycles*(p%den_s+p%ann_s)+(2*p%cycles-1)*abs(p%den_c-p%ann_c)/p%ramp_c_s
 end function
 logical function calculator_fields_ok(p) result(ok)
  type(therapy_profile),intent(in)::p
  ok=.false.
  if(.not.ieee_is_finite(p%rx_volume).or..not.ieee_is_finite(p%template_ul))return
  if(.not.ieee_is_finite(p%mix_stock_x).or..not.ieee_is_finite(p%excess_pct).or..not.ieee_is_finite(p%dead_ul))return
  if(any(.not.ieee_is_finite(p%oligo_stock)).or.any(.not.ieee_is_finite(p%oligo_final)))return
  if(p%rx_volume<1.or.p%rx_volume>1000.or.p%template_ul<0.or.p%template_ul>=p%rx_volume)return
  if(p%mix_stock_x<1.or.p%mix_stock_x>100.or.p%excess_pct<0.or.p%excess_pct>100.or.p%dead_ul<0.or.p%dead_ul>10000)return
  if(any(p%oligo_stock<=0).or.any(p%oligo_stock>10000).or.any(p%oligo_final<0).or.any(p%oligo_final>10000))return
  ok=.true.
 end function
 subroutine reaction_recipe(p,t,v,n,mult,ok)
  type(therapy_profile),intent(in)::p
  integer,intent(in)::t
  real(c_double),intent(out)::v(24),mult
  integer,intent(out)::n
  logical,intent(out)::ok
  integer::g,j
  v=0;mult=0;n=0;ok=.false.
  if(.not.cross_ok(p))return
  if(.not.calculator_fields_ok(p))return
  if(.not.any(p%tube(1:p%nref+1)==t))return
  n=(p%samples*p%extracts*p%reps+sum(p%controls))*p%batches
  v(2)=p%rx_volume/p%mix_stock_x;v(24)=p%template_ul
  do g=1,p%nref+1
   if(p%tube(g)/=t)cycle
   do j=1,3
    v(2+3*(g-1)+j)=p%rx_volume*p%oligo_final(j,g)/p%oligo_stock(j,g)
   end do
  end do
  v(1)=p%rx_volume-sum(v(2:24))
  ! Fixed dead volume is extra COMMON mix, never pooled sample or control material.
  mult=n*(1+p%excess_pct/100d0)+p%dead_ul/(p%rx_volume-p%template_ul)
  ok=v(1)>=-1d-9
  if(abs(v(1))<1d-9)v(1)=0
 end subroutine
 integer function planned_wells(p) result(n)
  type(therapy_profile),intent(in)::p
  n=(p%samples*p%extracts*p%reps+sum(p%controls))*tube_count(p)
 end function
 ! Number of optical readings taken, which stays the same in either layout.
 integer function planned_readings(p) result(n)
  type(therapy_profile),intent(in)::p
  n=(p%samples*p%extracts*p%reps+sum(p%controls))*(p%nref+1)
 end function
 function effective_code(p,i) result(code)
  type(therapy_profile),intent(in)::p
  integer,intent(in)::i
  character(len=24)::code
  code=p%scodes(i)
  if(len_trim(code)==0)code='S'//trim(integer_text(i))//'-'//trim(heritage_name(p%seed,i))
 end function
 logical function profile_ok(p) result(ok)
  type(therapy_profile),intent(in)::p
  integer::i,j
  ok=.false.
  if(p%catalog<1.or.p%catalog>np.or.p%mode<1.or.p%mode>2)return
  if(p%nref<1.or.p%nref>6.or.p%samples<1.or.p%samples>12.or.p%extracts<1.or.p%extracts>3)return
  if(p%reps<1.or.p%reps>6.or.p%cycles<15.or.p%cycles>tc.or.p%batches<1.or.p%batches>th)return
  if(p%minrep<1.or.p%minrep>p%reps.or.any(p%controls<0).or.any(p%controls>6))return
  if(p%fault<0.or.p%fault>16.or.p%seed<1.or.p%seed>999999)return
  if(.not.ieee_is_finite(p%targetcq).or..not.ieee_is_finite(p%refcq).or..not.ieee_is_finite(p%rt_yield))return
  if(.not.ieee_is_finite(p%efficiency).or..not.ieee_is_finite(p%threshold).or..not.ieee_is_finite(p%rep_sd))return
  if(.not.ieee_is_finite(p%speed).or..not.ieee_is_finite(p%copyfactor))return
  if(p%targetcq<12.or.p%targetcq>60.or.p%refcq<12.or.p%refcq>45)return
  if(p%efficiency<1.4d0.or.p%efficiency>2.or.p%threshold<.0001d0.or.p%threshold>2000)return
  if(p%rt_yield<.01d0.or.p%rt_yield>1.or.p%rep_sd<.05d0.or.p%rep_sd>5)return
  if(p%speed<10.or.p%speed>2000.or.p%copyfactor<0.or.p%copyfactor>1000000)return
  if(.not.ieee_is_finite(p%std_m).or..not.ieee_is_finite(p%std_b).or..not.ieee_is_finite(p%dna_ng))return
  if(p%std_m<-4.5d0.or.p%std_m>-2.5d0.or.p%std_b<20.or.p%std_b>50.or.p%dna_ng<1.or.p%dna_ng>2000)return
  if(planned_wells(p)>384)return
  ! a multiplex panel keeps the reaction count down but not the optical readings,
  ! and the stored traces are indexed by reading, so that total is capped too
  if(planned_readings(p)>tm)return
  do i=1,p%nref+1
   if(.not.identifier(p%genes(i)))return
   do j=1,i-1
    if(upper(p%genes(i))==upper(p%genes(j)))return
   end do
  end do
  if(.not.calculator_fields_ok(p))return
  if(.not.cycling_fields_ok(p))return
  if(.not.cross_ok(p))return
  if(p%plex<1.or.p%plex>3)return
  do i=1,p%nref+1
   if(p%tube(i)<1.or.p%tube(i)>7)return
   do j=1,i-1
    ! two primer/probe sets in the same tube cannot share one optical filter
    if(p%tube(i)==p%tube(j).and.upper(p%channels(i))==upper(p%channels(j)))return
   end do
  end do
  if(p%plate/=96.and.p%plate/=384)return
  if(.not.ieee_is_finite(p%plex_shift))return
  if(p%plex_shift<0.or.p%plex_shift>3)return
  do i=1,p%nref+1
   if(.not.identifier(p%channels(i)))return
   do j=1,i-1
    if(p%tube(i)==p%tube(j).and.upper(p%channels(i))==upper(p%channels(j)))return
   end do
  end do
  do i=1,p%samples
   if(.not.identifier(effective_code(p,i)))return
   do j=1,i-1
    if(upper(effective_code(p,i))==upper(effective_code(p,j)))return
   end do
  end do
  ok=.true.
 end function
 real(c_double) function noise() result(v)
  rng=modulo(rng*16807d0,2147483647d0);v=rng/2147483647d0-.5d0
 end function
 ! Synthetic Cq effects in cycles. Additive nested effects approximate the
 ! nested sample, extraction and well effects. Within-well scale benchmark:
 ! Nettle et al. Fig 1, doi:10.1371/journal.pone.0216118 (0.053 and 0.095 cycles).
 ! Coefficients are teaching assumptions. Each term has a keyed random stream.
 pure real(real64) function cq_normal(seed,level,sample,extraction,target,replicate) result(z)
  integer,intent(in)::seed,level,sample,extraction,target,replicate
  integer(int64),parameter::prime=2147483647_int64
  integer(int64)::state
  integer::i,key(5)
  real(real64)::u,v
  key=[level,sample,extraction,target,replicate]
  state=modulo(int(seed,int64),prime-1)+1
  do i=1,size(key)
   state=modulo(state*48271_int64+key(i)+1,prime)
   state=modulo(state*state+17_int64,prime)
  end do
  u=real(state+1,real64)/real(prime+1,real64)
  state=modulo(48271_int64*state+1,prime)
  v=real(state+1,real64)/real(prime+1,real64)
  z=sqrt(-2.0_real64*log(u))*cos(2.0_real64*acos(-1.0_real64)*v)
 end function

 pure real(real64) function cq_variation(seed,s,e,g,r,tube,nominal) result(offset)
  integer,intent(in)::seed,s,e,g,r,tube
  real(real64),intent(in)::nominal
  real(real64)::well_sd
  well_sd=0.075_real64+0.015_real64*min(12.0_real64,max(0.0_real64,nominal-28.0_real64))
  offset=0.32_real64*cq_normal(seed,1,s,0,0,0) &
   +0.16_real64*cq_normal(seed,2,s,e,0,0) &
   +0.20_real64*cq_normal(seed,3,s,0,g,0) &
   +0.06_real64*cq_normal(seed,4,s,e,tube,r) &
   +well_sd*cq_normal(seed,5,s,e,g,r)
 end function
 subroutine start_therapy()
  integer::s,e,r,g,k,role,w,pw
  real(c_double)::desired,mid,amp,rate,rtshift,v,ampw,ratew,basew,sdw,aw,rw
  if(active)return
  if(tp%threshold<20d0)then
   tmessage='Virtual detector units need threshold >=20. Smaller thresholds are available for imported normalized signals.';return
  end if
  if(.not.profile_ok(tp))then
   tmessage='Invalid profile or more than 384 reactions. No run created.';return
  end if
  if(left_runs==0)left_runs=tp%batches
  if(hn+left_runs>th)then
   capacity_notice=.true.
   tmessage='Eight-run history capacity. Export runs, then reload the local page for a new batch.';left_runs=0;return
  end if
  tr=therapy_run(p=tp);tr%serial=hn+1;tr%ns=tp%samples;tr%ncy=0;tr%fault_version=2;tr%applied_fault=tp%fault
  if(tp%cross_enabled==1)then
   tr%cross_applied=1;tr%cross_names=tp%cross_channels;tr%cross_coeff=tp%cross_matrix;tr%fault_version=3
  end if
  tr%source='CATRINA simulated assay | hierarchical Cq variation v1';tr%simulation_seed=tp%seed+hn*997;rng=tr%simulation_seed;step_cycle=0;clock_ms=0
  w=0
  pw=0
  do s=1,tp%samples
   tr%samples(s)=effective_code(tp,s)
   do e=1,tp%extracts
    do r=1,tp%reps
     ! every gene goes to its configured tube; genes sharing a tube are one multiplex reaction
     do g=1,tp%nref+1
      w=w+1;tr%role(w)=0;tr%si(w)=s;tr%ext(w)=e;tr%repn(w)=r;tr%sample(w)=tr%samples(s);tr%target(w)=tp%genes(g)
      tr%well(w)=pw+tube_rank(tp,g);tr%channel(w)=tp%channels(g)
     end do
     pw=pw+tube_count(tp)
    end do
   end do
  end do
  do role=1,4
   do r=1,tp%controls(role)
    do g=1,tp%nref+1
     w=w+1;tr%role(w)=role;tr%repn(w)=r;tr%target(w)=tp%genes(g)
     tr%well(w)=pw+tube_rank(tp,g);tr%channel(w)=tp%channels(g)
     select case(role)
     case(1);tr%sample(w)='NTC'
     case(2);tr%sample(w)='EXTRACTION_BLANK'
     case(3);tr%sample(w)='POSITIVE_CONTROL'
     case(4);tr%sample(w)='NO_RT'
     end select
    end do
    pw=pw+tube_count(tp)
   end do
  end do
  tr%nm=w;rate=log(tp%efficiency);amp=4000;rtshift=0
  if(tp%mode==1)rtshift=-log(tp%rt_yield)/log(2d0)
  do w=1,tr%nm
   g=gene_index(tr,tr%target(w))
   if(g==0)then
    left_runs=0;tmessage='Invalid virtual target mapping. No run created.';return
   end if
   desired=tp%refcq+.45d0*(g-2)
   if(g==1)desired=tp%targetcq+.9d0*max(0,tr%si(w)-1)
   desired=desired+rtshift
   if(tr%role(w)==0)then
    desired=desired+cq_variation(tr%simulation_seed,tr%si(w),tr%ext(w),g,tr%repn(w),tp%tube(g),desired)
   else
    desired=desired+.22d0*noise()
   end if
   if(tp%fault==1.and.tr%role(w)==0)desired=desired+3 ! synthetic RNA/template loss
   if(tp%fault==2.and.tr%role(w)==0)desired=desired+2+noise() ! synthetic inhibition
   if(tp%fault==3.and.tr%role(w)==0.and.g==2)desired=desired+tr%si(w)*1.5d0
   ! assumed multiplex competition, applied only where this gene really shares its tube
   if(shares_tube(tp,g).and.tr%role(w)==0)then
    if(g>1)desired=desired+tp%plex_shift*max(0d0,min(1d0,(desired-tp%refcq)/5d0))
    if(g==1.and.desired>tp%refcq)desired=desired+tp%plex_shift
   end if
   if(tr%role(w)==1.or.tr%role(w)==2.or.tr%role(w)==4)desired=999
   if(tp%fault==4.and.tr%role(w)==1)desired=30
   if(tp%fault==5.and.tr%role(w)==4)desired=27
   ! r17: named scenarios 6-16, after the MISSY R2 F90 case catalogue, expressed on this
   ! assay. Each one changes the curve the way the real failure would, so the controls and
   ! the quality pass have something to catch. ampw/ratew/basew/sdw are per reading.
   ampw=1;ratew=1;basew=0;sdw=1
   select case(tp%fault)
   case(6)                                          ! probe degraded on the target channel
    if(g==1)then
     ampw=.4d0;desired=desired+.4d0
    end if
   case(7);ratew=.93d0                              ! low amplification efficiency, all assays
   case(8)                                          ! inhibition carried by one extraction
    if(tr%role(w)==0.and.tr%ext(w)==2)then
     desired=desired+2.5d0;ratew=.96d0
    end if
   case(9)                                          ! pipetting error in one replicate
    if(tr%role(w)==0.and.mod(tr%repn(w)-1,max(1,tp%reps))==2)then
     desired=desired+1.2d0;sdw=3
    end if
   case(10)                                         ! optical channel loss
    if(upper(tr%channel(w))==upper(tp%channels(1)))ampw=0d0
   case(11);basew=18                                ! baseline drift
   case(12)                                         ! reference gene instability
    if(g>1.and.tr%role(w)==0)then
     desired=desired+.8d0;sdw=4
    end if
   case(13);if(tr%role(w)==1)desired=34             ! late NTC contamination
   case(14);if(tr%role(w)==2)desired=31             ! extraction blank contamination
   case(15)                                         ! evaporation or a poor seal
    desired=desired+1;ampw=.8d0;sdw=2
   case(16)
    ! Applied after constructing every source trace, from an immutable source buffer.
   end select
   aw=amp*ampw;rw=rate*ratew
   mid=desired+log(max(1.0001d0,aw/tp%threshold)-1d0)/rw
   do k=1,tp%cycles
    v=rw*(real(k,c_double)-mid);v=max(-700d0,min(700d0,v))
    tr%x(k,w)=k
    tr%y(k,w)=max(0d0,50d0+basew*(k-1)+aw/(1d0+exp(-v))+3d0*sdw*noise())
   end do
   tr%physical(w)=w
  end do
  if(tp%fault==16.or.tr%cross_applied==1)call apply_crosstalk(tr)
  active=.true.;tmessage='Virtual run: synthetic molecular measurements; one reading per integer cycle.'
 end subroutine
 integer function gene_index(r,name) result(g)
  type(therapy_run),intent(in)::r
  character(len=*),intent(in)::name
  integer::i
  g=0
  if(r%p%nref<0.or.r%p%nref>=size(r%p%genes).or.len_trim(name)==0)return
  do i=1,r%p%nref+1
   if(name/=r%p%genes(i))cycle
   if(g/=0)then
    g=0;return
   end if
   g=i
  end do
 end function
 ! An exact name alone does not authorize exchanging target and reference roles.
 integer function reaction_gene(r,w) result(g)
  type(therapy_run),intent(in)::r
  integer,intent(in)::w
  g=0
  if(w<1.or.w>min(r%nm,tm))return
  g=gene_index(r,r%target(w))
  if(g==0.or.r%virtual==1)return
  if(r%source_type(w)/=merge('toi','ref',g==1))g=0
 end function
 ! CATRINA's fixed early-window baseline, in the same detector units as each read.
 ! Callers establish availability of observations 2 through 6 before using this value.
 pure real(c_double) function early_read_baseline(r,w) result(value)
  type(therapy_run),intent(in)::r
  integer,intent(in)::w
  value=sum(r%y(2:6,w))/5d0
 end function
 subroutine calculate_cq(r,upper_read)
  type(therapy_run),intent(inout)::r
  integer,intent(out),optional::upper_read(:)
  real(c_double)::base,a,b,cut
  integer::w,k,n
  r%cq=0
  if(present(upper_read))upper_read=0
  do w=1,r%nm
   n=min(r%npnt(w),r%ncy)
   if(n==0)then
    r%cq(w)=r%storedcq(w);cycle
   end if
   if(n<7)cycle
   base=early_read_baseline(r,w);cut=base+r%p%threshold
   do k=2,n
    a=r%y(k-1,w);b=r%y(k,w)
    if(b>=cut.and.a<cut.and.b>a)then
     r%cq(w)=r%x(k-1,w)+(cut-a)/(b-a)*(r%x(k,w)-r%x(k-1,w))
     if(present(upper_read))then
      if(w<=size(upper_read))upper_read(w)=k
     end if
     exit
    end if
   end do
  end do
 end subroutine
 subroutine therapy_tick(ms)
  real(c_double),intent(in)::ms

  if(.not.active)return
  clock_ms=clock_ms+max(0d0,min(10000d0,ms))
  do while(clock_ms>=tr%p%speed.and.active)
   clock_ms=clock_ms-tr%p%speed;step_cycle=step_cycle+1;tr%ncy=step_cycle;tr%npnt(1:tr%nm)=step_cycle
   if(step_cycle>=tr%p%cycles)then
    tr%complete=1;call calculate_cq(tr);hn=hn+1;hist(hn)=tr;chosen=hn;active=.false.;left_runs=left_runs-1
    tmessage='Virtual run filed. Review controls before interpreting relative measurements.'
    if(left_runs>0)call start_therapy()
   end if
  end do
 end subroutine
 subroutine therapy_stop()
  if(.not.active)return
  tr%complete=0;call calculate_cq(tr);hn=hn+1;hist(hn)=tr;chosen=hn;active=.false.;left_runs=0
  tmessage='Stopped run filed as incomplete. No valid research interpretation assigned.'
 end subroutine
 subroutine group_stats(r,s,g,avg,sdv,n,total)
  type(therapy_run),intent(in)::r
  integer,intent(in)::s,g
  real(c_double),intent(out)::avg,sdv
  integer,intent(out)::n,total
  integer::w
  avg=0;sdv=0;n=0;total=0
  do w=1,r%nm
   if(r%role(w)/=0.or.r%si(w)/=s.or.reaction_gene(r,w)/=g)cycle
   total=total+1
   if(.not.ieee_is_finite(r%cq(w)))cycle
   if(r%cq(w)<=0)cycle
   n=n+1;avg=avg+r%cq(w)
  end do
  if(n==0)return
  avg=avg/n
  if(n>1)then
   do w=1,r%nm
    if(r%role(w)/=0.or.r%si(w)/=s.or.reaction_gene(r,w)/=g)cycle
    if(.not.ieee_is_finite(r%cq(w)))cycle
    if(r%cq(w)<=0)cycle
    sdv=sdv+(r%cq(w)-avg)**2
   end do
   sdv=sqrt(sdv/(n-1))
  end if
 end subroutine
 ! Wermke et al., Methods, "Determination of PRAME expression"
 ! (doi:10.1038/s41591-025-03650-6). In cycles, DeltaCt = PRAME Ct minus
 ! the arithmetic mean of the three named reference Cts, one vote per gene.
 subroutine assess_sample(r,s,status,delta,fold,study)
  type(therapy_run),intent(in)::r
  integer,intent(in)::s
  integer,intent(out)::status
  real(c_double),intent(out)::delta,fold
  type(wermke_assessment),optional,intent(out)::study
  real(c_double)::ref
  character(len=24)::affected
  call assess_configured_sample(r,s,status,delta,fold,ref,affected)
  if(.not.present(study))return
  study=wermke_assessment()
  study%affected_assay=wermke_panel_issue(r%p)
  if(study%affected_assay/=''.or.r%p%mode/=1.or.r%p%nref/=3)return
  if(status/=1)then
   study%affected_assay=affected
   return
  end if
  study%reference_mean=ref
  study%delta_ct=delta
  study%available=.true.
 end subroutine

 function wermke_panel_issue(p) result(assay)
  type(therapy_profile),intent(in)::p
  character(len=24)::assay
  integer::g,i,matches
  assay=wermke_genes(1)
  if(upper(p%genes(1))/=assay)return
  do g=2,4
   assay=wermke_genes(g)
   matches=0
   do i=2,p%nref+1
    if(upper(p%genes(i))==assay)matches=matches+1
   end do
   if(matches/=1)return
  end do
  do i=2,p%nref+1
   assay=upper(p%genes(i))
   if(.not.any(wermke_genes(2:4)==assay))return
  end do
  assay=''
 end function

 logical function group_passes(p,mean,sd,n,total)
  type(therapy_profile),intent(in)::p
  real(c_double),intent(in)::mean,sd
  integer,intent(in)::n,total
  group_passes=ieee_is_finite(mean).and.ieee_is_finite(sd).and.n>=p%minrep.and.n==total.and.sd<=p%rep_sd
 end function

 subroutine assess_configured_sample(r,s,status,delta,fold,ref,affected)
  type(therapy_run),intent(in)::r
  integer,intent(in)::s
  integer,intent(out)::status
  real(c_double),intent(out)::delta,fold,ref
  character(len=24),intent(out)::affected
  real(c_double)::m,sdv,m0,ref0,anchor,anchor0
  integer::g,n,total,counts(4,7),bad,w,j,invalid_well
  status=0;delta=0;fold=0;counts=0;bad=0;ref=0;affected=''
  invalid_well=0
  if(r%complete/=1.or.r%integrity/=1)then
   status=5;return
  end if
  do w=1,r%nm
   g=reaction_gene(r,w)
   if(g==0)then
    affected=r%target(w)
    status=6;return
   end if
   j=r%role(w)
   if(j==0.and.(r%si(w)==s.or.r%si(w)==1))then
    if(.not.ieee_is_finite(r%cq(w)))invalid_well=w
   end if
   if(j>0.and.j<=4)then
    counts(j,g)=counts(j,g)+1
    if(.not.ieee_is_finite(r%cq(w)))then
     affected=r%target(w);bad=bad+1;cycle
    end if
    if(j==3.and.r%cq(w)<=0)bad=bad+1
    if(j/=3.and.r%cq(w)>0)bad=bad+1
   end if
  end do
  do j=1,4
   do g=1,r%p%nref+1
    if(counts(j,g)<r%p%controls(j))bad=bad+1
   end do
  end do
  if(r%p%controls(1)==0.or.r%p%controls(2)==0.or.r%p%controls(3)==0)bad=bad+1
  if(r%p%mode==1.and.r%p%controls(4)==0)bad=bad+1
  if(bad>0)then
   status=2;return
  end if
  ! Saved Cq values alone cannot substantiate independently reanalysed QC.
  do w=1,r%nm
   if(r%npnt(w)<7)then
    affected=r%target(w)
    status=7;return
   end if
  end do
  if(invalid_well>0)then
   affected=r%target(invalid_well)
   status=3;return
  end if
  ! Compare the reference-gene balance with sample 1. This detects a single
  ! reference drifting relative to the other genes, not common-mode biology.
  if(r%p%nref>1)then
   call group_stats(r,s,2,anchor,sdv,n,total)
   if(n==0)then
    affected=r%p%genes(2)
    status=3;return
   end if
   call group_stats(r,1,2,anchor0,sdv,n,total)
   if(n==0)then
    affected=r%p%genes(2)
    status=3;return
   end if
   do g=3,r%p%nref+1
    call group_stats(r,s,g,m,sdv,n,total)
    call group_stats(r,1,g,m0,sdv,n,total)
    if(abs((m-anchor)-(m0-anchor0))>1d0)then
     affected=r%p%genes(g)
     status=3;return
    end if
   end do
  end if
  do g=2,r%p%nref+1
   call group_stats(r,s,g,m,sdv,n,total)
   if(.not.group_passes(r%p,m,sdv,n,total))then
    affected=r%p%genes(g)
    status=3;return
   end if
   ref=ref+m/r%p%nref
  end do
  call group_stats(r,s,1,m,sdv,n,total)
  if(n==0)then
   affected=r%p%genes(1)
   status=4;return
  end if
  if(.not.group_passes(r%p,m,sdv,n,total))then
   affected=r%p%genes(1)
   status=3;return
  end if
  ! Calibrator is sample 1; its replicate quality must also pass.
  ref0=0
  do g=2,r%p%nref+1
   call group_stats(r,1,g,m0,sdv,n,total)
   if(.not.group_passes(r%p,m0,sdv,n,total))then
    affected=r%p%genes(g)
    status=3;return
   end if
   ref0=ref0+m0/r%p%nref
  end do
  call group_stats(r,1,1,m0,sdv,n,total)
  if(.not.group_passes(r%p,m0,sdv,n,total))then
   affected=r%p%genes(1)
   status=3;return
  end if
  delta=m-ref
  if(r%p%mode==1)then
   fold=r%p%efficiency**(-(delta-(m0-ref0)))
  else
   fold=r%p%efficiency**(-delta)
   if(r%p%copyfactor>0)fold=fold*r%p%copyfactor
  end if
  status=1
 end subroutine
 ! r7: absolute lentiviral-vector copies per ug genomic DNA from the mean target Cq of sample s and the
 ! entered standard curve (Cq = std_b + std_m*log10(copies per reaction)). Research estimate only.
 subroutine vector_copies_ug(r,s,copies,ok)
  type(therapy_run),intent(in)::r
  integer,intent(in)::s
  real(c_double),intent(out)::copies
  logical,intent(out)::ok
  real(c_double)::m,sdv
  integer::n,total
  copies=0;ok=.false.
  if(r%p%mode/=2)return
  call group_stats(r,s,1,m,sdv,n,total)
  if(n==0)then
   ok=.true.;return
  end if
  copies=10d0**((m-r%p%std_b)/r%p%std_m)*1000d0/r%p%dna_ng;ok=ieee_is_finite(copies)
 end subroutine
 function review_text(status) result(s)
  integer,intent(in)::status
  character(len=90)::s
  select case(status)
  case(1);s='TECHNICAL QC PASS - research measurement only'
  case(2);s='CONTROL FAILURE / required control missing'
  case(3);s='REVIEW: missing or inconsistent replicates / reference genes'
  case(4);s='Target not detected; reference/control checks satisfied'
  case(5);s='INCOMPLETE / unverified integrity: review required'
  case(6);s='UNMAPPED TARGETS: edit target / reference genes before review'
  case(7);s='REVIEW: insufficient raw cycle readings; saved Cq is not independent QC'
  case default;s='No review available'
  end select
 end function
end module
