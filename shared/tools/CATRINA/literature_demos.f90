! All Cq values here are assumed synthetic anchors, not extracted patient measurements.
module literature_demos
 use therapy_model
 implicit none
 character(len=55),parameter::demo_titles(6)=[character(len=55):: &
 'PRAME expression gradient / three references','PRAME alternative reference panel','PRAME unstable reference / QC review', &
 'PRAME no-RT contamination / QC failure','Lentiviral Psi vector DNA dilution series','IMA203-like persistence shape / vector DNA']
 ! Demo 6 copies/ug gDNA are synthetic; only the shape follows Wermke 2025 (rapid peak, median Tmax day 3.5;
 ! gradual decline; detectable >2 years in long-term follow-up). Not patient data.
 real(c_double),parameter::demo6_copies(8)=[2d4,1.5d5,6d4,2d4,5d3,2d3,8d2,3d2]
 character(len=6),parameter::demo6_names(8)=[character(len=6)::'D1','D4','D14','D28','M3','M6','M12','M24']
contains
 subroutine start_literature_demo(n)
  integer,intent(in)::n
  integer::w,s,g,k,r
  real(c_double)::desired,mid,v
  if(active.or.n<1.or.n>6)return
  tp=therapy_profile();call choose_profile(1);tp%samples=5;tp%seed=51000+n;tp%rt_yield=1;tp%batches=1
  if(n==2)tp%genes(2:4)=[character(len=24)::'GUSB','PSMB4','VPS29']
  if(n==3)tp%fault=3
  if(n==4)tp%fault=5
  if(n>=5)call choose_profile(2)
  if(n==6)tp%samples=8
  left_runs=0;call start_therapy();if(.not.active)return
  tr%format='prame-synthetic'
  tr%source='SYNTHETIC PRAME demo '//trim(integer_text(n))//'; methods: 10.1038/s41591-025-03650-6; Cq anchors assumed, not patient data'
  if(n==2)tr%source='SYNTHETIC PRAME; reference method 10.3389/fimmu.2023.1121973 and mmc2.pdf p13; Cq values assumed'
  if(n==4)tr%source='SYNTHETIC PRAME no-RT failure; 010202.pdf p17 provides general no-RT method context, not PRAME data'
  if(n==5)tr%source='SYNTHETIC lentiviral Psi vector DNA (method per 10.1038/s41591-025-03650-6); dilution Cq and reference levels assumed'
  if(n==6)tr%source='SYNTHETIC persistence shape per Wermke 2025 Ext. Data Fig. 6; copies/ug assumed; standard curve as entered'
  if(n==6)then
   do s=1,8
    tr%samples(s)=demo6_names(s)
   end do
   do w=1,tr%nm
    if(tr%role(w)==0)tr%sample(w)=tr%samples(tr%si(w))
   end do
  end if
  tr%source=trim(tr%source)//" | hierarchical Cq v1"
  do w=1,tr%nm
   if(tr%role(w)/=0)cycle
   s=tr%si(w);g=gene_index(tr,tr%target(w));r=tr%repn(w)
   if(g==0)then
    active=.false.;left_runs=0;tmessage='Invalid demo target mapping. No run created.';return
   end if
   desired=23d0+.3d0*(g-2)
   if(g==1)desired=20d0+4d0*(s-1)
   if(n==5.and.g==1)desired=20d0+3.4d0*(s-1)
   if(n==6.and.g==1)desired=tp%std_b+tp%std_m*log10(demo6_copies(s)*tp%dna_ng/1000d0)
   if(n==6.and.g>1)desired=23d0+.3d0*(g-2)
   if(n==3.and.g==2)desired=desired+1.5d0*(s-1)
   desired=desired+cq_variation(tr%simulation_seed,s,tr%ext(w),g,r,tp%tube(g),desired)
   mid=desired+log(4000d0/tp%threshold-1d0)/log(tp%efficiency)
   do k=1,tp%cycles
    v=max(-700d0,min(700d0,log(tp%efficiency)*(k-mid)))
    tr%y(k,w)=max(0d0,50d0+4000d0/(1d0+exp(-v))+.2d0*noise())
   end do
  end do
  tmessage='PRAME-ONLY SYNTHETIC DEMO. Methods are referenced; numerical levels, curves, controls and noise are assumed.'
 end subroutine
end module
