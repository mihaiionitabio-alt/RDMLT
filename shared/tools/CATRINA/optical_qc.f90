! SPDX-License-Identifier: GPL-3.0-only
! Measurement-only optical QC. Never reads selected/injected scenario identifiers.
module optical_qc
 use iso_c_binding
 use, intrinsic::ieee_arithmetic
 use therapy_model,only:therapy_run,tm,tc,tg,th,upper
 use native_model,only:integer_text,real_text
 use native_io,only:add,used,work,json_number
 implicit none
 integer,parameter::ocap=1152
 character(len=*),parameter::opt_policy='CATRINA-OPTICAL-1.1'
 real(c_double),parameter::opt_leak_limit=.02d0,opt_r2_limit=.95d0,opt_excess_limit=.02d0,opt_agreement=.25d0
 type optical_trace
  integer::kind=0,role=0,ext=0,rep=0,n=0
  character(len=64)::id='',sample=''
  character(len=24)::target=''
  character(len=8)::channel='',donor=''
  real(c_double)::y(tc)=0
 end type
 type(optical_trace),save::ot(ocap)
 integer,save::ot_count=0,op_status=2,op_assessed=0,op_eligible=0,op_unusable=0,op_supported=0,op_wells=0,op_discrepant=0,op_nc=0
 logical,save::op_bound(th)=.false.,op_loaded=.false.,op_required(tg,tg)=.false.
 character(len=64),save::op_setid=''
 character(len=8),save::op_channels(tg)=''
 character(len=160),save::op_note='Optical controls not assessed.'
 real(c_double),save::op_slope(tg,tg)=0,op_lower(tg,tg)=0,op_r2(tg,tg)=0
 integer,save::op_n(tg,tg)=0
 character(len=:),allocatable,save::op_csv
contains
 subroutine csv_fields(line,v,n,ok)
  character(len=*),intent(in)::line
  character(len=128),intent(out)::v(12)
  integer,intent(out)::n
  logical,intent(out)::ok
  integer::i,j,l
  logical::quoted
  v='';n=1;j=0;i=1;l=len_trim(line);quoted=.false.;ok=.false.
  do while(i<=l)
   if(line(i:i)=='"')then
    if(quoted.and.i<l)then
     if(line(i+1:i+1)=='"')then
      if(j==128)return
      j=j+1;v(n)(j:j)='"';i=i+2;cycle
     end if
    end if
    quoted=.not.quoted
   else if(line(i:i)==','.and..not.quoted)then
    n=n+1;j=0;if(n>12)return
   else
    if(j==128)return
    j=j+1;v(n)(j:j)=line(i:i)
   end if
   i=i+1
  end do
  ok=.not.quoted.and.n==12
 end subroutine
 logical function token_ok(s) result(ok)
  character(len=*),intent(in)::s
  integer::i
  ok=len_trim(s)>0
  do i=1,len_trim(s)
   if(index('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-',s(i:i))==0)ok=.false.
  end do
 end function
 logical function opt_load(s,n) result(ok)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  type(optical_trace),allocatable::tmp(:)
  character(len=128)::v(12)
  character(len=64)::setid
  integer::pos,last,start,nf,i,j,k,count,kind,cycle,p,field
  real(c_double)::num(5)
  logical::good
  ok=.false.;op_note='Optical CSV rejected; previous control data retained.'
  if(n<50.or.n>4194304)return
  allocate(tmp(ocap));pos=1;count=0;setid=''
  last=index(s,achar(10));if(last<1)return
  if(trim(s(:last-1))/='kind,set_id,trace_id,target,channel,sample,role,extraction,replicate,donor,cycle,fluorescence')then
   ! Windows carriage return in the header.
   if(trim(s(:last-2))/='kind,set_id,trace_id,target,channel,sample,role,extraction,replicate,donor,cycle,fluorescence')return
  end if
  pos=last+1
  do while(pos<=n)
   start=pos;last=index(s(pos:),achar(10))
   if(last==0)then
    last=n+1
   else
    last=pos+last-1
   end if
   pos=last+1;i=last-1
   if(i>=start)then
    if(s(i:i)==achar(13))i=i-1
   end if
   if(i<start)cycle
   call csv_fields(s(start:i),v,nf,good);if(.not.good)return
   kind=0;if(v(1)=='singleplex')kind=1
   if(v(1)=='singlecolour')kind=2
   if(kind==0.or..not.token_ok(v(2)).or..not.token_ok(v(3)).or.len_trim(v(2))>64.or.len_trim(v(3))>64)return
   if(.not.token_ok(v(5)).or.len_trim(v(5))>8.or.len_trim(v(4))>24.or.len_trim(v(6))>64)return
   if(count==0)setid=v(2)(:64)
   if(v(2)/=setid)return
   do field=1,5
    select case(field)
    case(1);j=7
    case(2);j=8
    case(3);j=9
    case(4);j=11
    case(5);j=12
    end select
    p=1;call json_number(trim(v(j)),len_trim(v(j)),p,num(field),good)
    if(.not.good.or.p<=len_trim(v(j)).or..not.ieee_is_finite(num(field)))return
   end do
   if(any(abs(num(1:4)-anint(num(1:4)))>0))return
   if(num(1)<0.or.num(1)>4.or.num(2)<0.or.num(2)>3.or.num(3)<1.or.num(3)>6.or.num(4)<1.or.num(4)>tc.or.abs(num(5))>1d12)return
   if(kind==1.and.(.not.token_ok(v(4)).or..not.token_ok(v(6))))return
   if(kind==2.and.(.not.token_ok(v(10)).or.len_trim(v(10))>8))return
   k=0
   do j=1,count
    if(tmp(j)%kind==kind.and.tmp(j)%id==v(3).and.upper(tmp(j)%channel)==upper(v(5)))then
     k=j;exit
    end if
   end do
   if(k==0)then
    if(count==ocap)return
    count=count+1;k=count
    tmp(k)%kind=kind;tmp(k)%id=v(3)(:64);tmp(k)%target=v(4)(:24);tmp(k)%channel=upper(v(5));tmp(k)%sample=v(6)(:64)
    tmp(k)%role=nint(num(1));tmp(k)%ext=nint(num(2));tmp(k)%rep=nint(num(3));tmp(k)%donor=upper(v(10))
   else
    if(tmp(k)%target/=v(4).or.tmp(k)%sample/=v(6).or.tmp(k)%role/=nint(num(1)).or.tmp(k)%ext/=nint(num(2)).or.tmp(k)%rep/=nint(num(3)).or.tmp(k)%donor/=upper(v(10)))return
   end if
   cycle=nint(num(4));if(cycle/=tmp(k)%n+1)return
   tmp(k)%n=cycle;tmp(k)%y(cycle)=num(5)
  end do
  if(count==0)return
  if(any(tmp(:count)%n<15))return
  ot(:count)=tmp(:count);ot_count=count;op_setid=setid;op_loaded=.true.;op_bound=.false.;op_csv=s(:n);ok=.true.
  op_note='Controls loaded. Attach only after confirming matched specimens, protocol, input and optical settings.'
 end function
 integer function channel_index(s) result(k)
  character(len=*),intent(in)::s
  integer::j
  k=0
  do j=1,op_nc
   if(upper(s)==op_channels(j))k=j
  end do
 end function
 integer function sp_match(r,w) result(k)
  type(therapy_run),intent(in)::r
  integer,intent(in)::w
  integer::i,count
  k=0;count=0
  do i=1,ot_count
   if(ot(i)%kind/=1)cycle
   if(ot(i)%target/=r%target(w).or.upper(ot(i)%channel)/=upper(r%channel(w)))cycle
   if(ot(i)%sample/=r%sample(w).or.ot(i)%role/=r%role(w).or.ot(i)%ext/=r%ext(w).or.ot(i)%rep/=r%repn(w))cycle
   if(ot(i)%n/=r%npnt(w))cycle
   count=count+1;k=i
  end do
  if(count/=1)k=0
 end function
 real(c_double) function net_plateau(y,n) result(v)
  integer,intent(in)::n
  real(c_double),intent(in)::y(:)
  v=sum(y(n-4:n))/5-sum(y(2:6))/5
 end function
 logical function plateau_ok(y,n) result(ok)
  integer,intent(in)::n
  real(c_double),intent(in)::y(:)
  real(c_double)::p
  p=net_plateau(y,n);ok=p>200.and.maxval(y(n-4:n))-minval(y(n-4:n))<.02d0*p
 end function
 subroutine opt_evaluate(r,which)
  type(therapy_run),intent(in)::r
  integer,intent(in)::which
  integer::w,d,i,j,k,c,h,n,m,idx(tm),nmatch,usedwell(tm)
  real(c_double)::sx,sy,sxx,sxy,syy,x,y,b,a,se,r2,lower,xx(tc),yy(tc),pred,own,observed,noise,extra,amp
  logical::leaky,repused(6),anymultiplex
  op_status=2;op_assessed=0;op_eligible=0;op_unusable=0;op_supported=0;op_wells=0;op_discrepant=0;op_nc=0;op_channels='';op_required=.false.
  op_slope=0;op_lower=1d30;op_r2=1;op_n=0;usedwell=0
  anymultiplex=.false.
  do w=1,r%nm
   if(r%well(w)<=0)cycle
   do d=1,w-1
    if(r%well(w)==r%well(d).and.upper(r%channel(w))/=upper(r%channel(d)))anymultiplex=.true.
   end do
  end do
  if(any(r%well(:r%nm)<=0).or.any(r%channel(:r%nm)==''))then
   op_note='UNASSESSED: physical-well or channel metadata missing.';return
  end if
  if(.not.anymultiplex)then
   op_status=1;op_note='No shared-well multicolour measurements; this optical comparison is not applicable.';return
  end if
  op_note='UNASSESSED: load measured matched singleplex and single-colour controls, then explicitly attach to this run.'
  if(which<1.or.which>th)return
  if(.not.op_loaded.or..not.op_bound(which))return
  op_note='UNASSESSED: incomplete, duplicate, mismatched or weak optical control evidence.'
  if(r%ncy<15.or.r%complete/=1)return
  do w=1,r%nm
   if(r%well(w)<1.or.r%well(w)>tm.or.r%npnt(w)/=r%ncy)return
   if(any(abs(r%x(1:r%ncy,w)-[(real(j,c_double),j=1,r%ncy)])>0))return
   idx(w)=sp_match(r,w);if(idx(w)==0)return
   if(channel_index(r%channel(w))==0)then
    if(op_nc==tg)return
    op_nc=op_nc+1;op_channels(op_nc)=upper(r%channel(w))
   end if
  end do
  do w=1,r%nm
   c=channel_index(r%channel(w))
   do d=1,r%nm
    if(d==w.or.r%well(d)/=r%well(w))cycle
    h=channel_index(r%channel(d));if(h/=c)op_required(h,c)=.true.
   end do
  end do
  do h=1,op_nc
   do c=1,op_nc
    if(.not.op_required(h,c))cycle
    repused=.false.
    do i=1,ot_count
     if(ot(i)%kind/=2.or.ot(i)%donor/=op_channels(h).or.ot(i)%channel/=op_channels(c))cycle
     j=0;nmatch=0
     do k=1,ot_count
      if(ot(k)%kind==2.and.ot(k)%id==ot(i)%id.and.ot(k)%channel==op_channels(h).and.ot(k)%donor==op_channels(h))then
       j=k;nmatch=nmatch+1
      end if
     end do
     if(nmatch/=1)return
     n=ot(i)%n;if(n/=ot(j)%n.or..not.plateau_ok(ot(j)%y,n))return
     if(repused(ot(i)%rep))return
     repused(ot(i)%rep)=.true.;m=0;sx=0;sy=0;sxx=0;sxy=0;syy=0
     amp=net_plateau(ot(j)%y,n)
     do k=7,n
      x=ot(j)%y(k)-sum(ot(j)%y(2:6))/5;y=ot(i)%y(k)-sum(ot(i)%y(2:6))/5
      if(x<max(20d0,.05d0*amp))cycle
      m=m+1;xx(m)=x;yy(m)=y;sx=sx+x;sy=sy+y;sxx=sxx+x*x;sxy=sxy+x*y;syy=syy+y*y
     end do
     if(m<5.or.sxx-sx*sx/m<=0)return
     b=(sxy-sx*sy/m)/(sxx-sx*sx/m);a=(sy-b*sx)/m
     se=sqrt(max(0d0,sum((yy(:m)-a-b*xx(:m))**2)/(m-2)/(sxx-sx*sx/m)))
     lower=b-2.2d0*se;r2=0
     if(syy-sy*sy/m>0)r2=(sxy-sx*sy/m)**2/((sxx-sx*sx/m)*(syy-sy*sy/m))
     op_n(h,c)=op_n(h,c)+1;op_slope(h,c)=op_slope(h,c)+b;op_lower(h,c)=min(op_lower(h,c),lower);op_r2(h,c)=min(op_r2(h,c),r2)
    end do
    if(op_n(h,c)<2)return
    op_slope(h,c)=op_slope(h,c)/op_n(h,c)
   end do
  end do
  leaky=any(op_required.and.op_lower>opt_leak_limit.and.op_r2>=opt_r2_limit)
  do w=1,r%nm
   if(r%role(w)/=0.and.r%role(w)/=3)cycle
   if(count(r%well(:r%nm)==r%well(w))<2)cycle
   c=channel_index(r%channel(w));if(.not.any(op_required(:,c)))cycle
   n=r%ncy;i=idx(w)
   op_eligible=op_eligible+1
   if(.not.plateau_ok(ot(i)%y,n).or..not.plateau_ok(r%y(:,w),n))then
    op_unusable=op_unusable+1;cycle
   end if
   own=net_plateau(ot(i)%y,n);observed=net_plateau(r%y(:,w),n);extra=observed-own
   noise=sqrt(sum((ot(i)%y(2:6)-sum(ot(i)%y(2:6))/5)**2)/4)
   pred=0
   do d=1,r%nm
    if(d==w.or.r%well(d)/=r%well(w))cycle
    h=channel_index(r%channel(d));j=idx(d)
    if(.not.op_required(h,c))cycle
    if(op_lower(h,c)<=opt_leak_limit.or.op_r2(h,c)<opt_r2_limit)cycle
    if(.not.plateau_ok(ot(j)%y,n))cycle
    pred=pred+op_slope(h,c)*net_plateau(ot(j)%y,n)
   end do
   op_assessed=op_assessed+1
   if(extra>max(opt_excess_limit*own,5*noise))op_discrepant=op_discrepant+1
   if(pred>opt_excess_limit*own.and.extra>max(opt_excess_limit*own,5*noise).and.abs(extra-pred)<=opt_agreement*pred)then
    op_supported=op_supported+1;usedwell(r%well(w))=1
   end if
  end do
  op_wells=count(usedwell>0)
  if(op_assessed<2)then
   op_note='UNASSESSED: matched plateaus are incomplete or not stable enough for optical comparison.';return
  end if
  if(leaky.and.op_wells>=2)then
   op_status=3;op_note='Spillover corroborated by single-colour slopes and matched singleplex excess in multiple physical wells.'
  else if(op_unusable>0)then
   op_status=2;op_note='Optical coverage incomplete: matched sample/positive plateaus are weak or unstable; no supported cause inferred.'
  else if(leaky.or.op_discrepant>0)then
   op_status=2;op_note='Optical evidence discordant: verify matching conditions and compensation; do not infer a cause from this alone.'
  else
   op_status=1;op_note='No spillover above this research policy detected in the supplied matched controls and measured run.'
  end if
 end subroutine
 function opt_verdict() result(s)
  character(len=10)::s
  s='REVIEW';if(op_status==1)s='PASS'
  if(op_status==3)s='FAIL'
 end function
 subroutine opt_json(r,which)
  type(therapy_run),intent(in)::r
  integer,intent(in)::which
  integer::h,c,n
  call opt_evaluate(r,which);used=0
  call add('{"policy":"'//opt_policy//'","controlSet":"'//trim(op_setid)//'","verdict":"'//trim(opt_verdict())//'","note":"'//trim(op_note)//'",')
  call add('"candidateReadings":'//trim(integer_text(op_eligible))//',"unusableReadings":'//trim(integer_text(op_unusable))//',')
  call add('"matchedReadingsAssessed":'//trim(integer_text(op_assessed))//',"corroboratingReadings":'//trim(integer_text(op_supported))//',"independentWells":'//trim(integer_text(op_wells))//',')
  call add('"thresholds":{"minimumSingleColourReplicates":2,"minimumDonorSignal":200,"leakFraction":0.02,"minimumR2":0.95,"minimumMatchedExcessFraction":0.02,"predictionToleranceFraction":0.25,"minimumCorroboratingWells":2},"pairs":[')
  n=0
  do h=1,op_nc
   do c=1,op_nc
    if(.not.op_required(h,c))cycle
    if(n>0)call add(',')
    n=n+1
    call add('{"donor":"'//trim(op_channels(h))//'","receiver":"'//trim(op_channels(c))//'","replicates":'//trim(integer_text(op_n(h,c)))//',"slope":'//trim(real_text(op_slope(h,c),8))//',"lowerBound":'//trim(real_text(min(1d10,op_lower(h,c)),8))//',"minimumR2":'//trim(real_text(op_r2(h,c),8))//'}')
   end do
  end do
  call add('],"limitations":"Research heuristics, not validated acceptance limits. Explicit attachment confirms matching conditions; metadata alone cannot verify them. No correction is applied to raw curves."}')
 end subroutine
 subroutine opt_csv_output(which)
  integer,intent(in)::which
  used=0
  if(which<1.or.which>th)return
  if(op_loaded.and.op_bound(which).and.allocated(op_csv))call add(op_csv)
 end subroutine
end module
