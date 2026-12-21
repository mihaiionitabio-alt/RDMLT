! SPDX-License-Identifier: GPL-3.0-only
! Molecule viewer extracted from the linked MISSY R2 F90 native_theatre/native_anim.
! Original controls, filtering, colours, contacts, clipping and atom measurement retained.
! Source: local MISSY-CATRINA-review Fortran reference; provenance in review notes.
module native_molecule_view
 use iso_c_binding
 use r2_framebuffer
 use r2_font
 use native_structure
 implicit none
 private
 public :: molecule_icon,mv_prepare,mv_si,mv_yaw,mv_pitch,mv_dist,mv_show,mv_col,mv_spin,mv_cut,mv_clip,mv_open,mv_draw,mv_pick,mv_clear,mv_tick,mv_show_name,mv_col_name,mv_np,mv_pk,mv_sx,mv_sy,mv_sz,mv_rg
 integer,save::logo_structure=1
 real(c_double),parameter::pi=3.141592653589793d0
 integer(c_int32_t),parameter::c_ink=int(z'FFF3E0EA',c_int32_t),c_orange=int(z'FF649BFF',c_int32_t),c_purple=int(z'FFC99ACB',c_int32_t),c_cyan=int(z'FFDCDC60',c_int32_t),c_green=int(z'FF8CFF6E',c_int32_t),c_yellow=int(z'FF46D2FF',c_int32_t)
 real(c_double),save::vx,vy,vw,vh,fcam,dcam,qcam(4)=[1d0,0d0,0d0,0d0],lit(3),woff(3)=0,wsc=1,cb(4)=[0d0,0d0,1d4,1d4]
 real(4),allocatable,save::zb(:,:)
 integer,save::zx0,zy0,zw=0,zh=0
 integer,save::mv_si=1,mv_show=1,mv_col=1,mv_np=0,mv_pk(2)=0,mv_dsi=0
 real(c_double),save::mv_yaw=.6d0,mv_pitch=-.25d0,mv_dist=150,mv_cut=8,mv_clip=0
 logical,save::mv_spin=.true.
 real(c_double),allocatable,save::mv_sx(:),mv_sy(:),mv_sz(:),mv_dna(:)
 real(c_double),save::mv_g(3)=0,mv_rg=0,mv_rmax=0
contains
 subroutine box(x,y,w,h,c)
  real(c_double),intent(in)::x,y,w,h
  integer(c_int32_t),intent(in)::c
  integer::i,j,i0,i1,j0,j1
  i0=max(nint(x*render_scale),nint(cb(1)*render_scale));i1=min(nint((x+w)*render_scale),nint(cb(3)*render_scale))-1
  j0=max(nint(y*render_scale),nint(cb(2)*render_scale));j1=min(nint((y+h)*render_scale),nint(cb(4)*render_scale))-1
  if(ibits(c,24,8)==255)then              ! opaque: fill whole rows
   i0=max(i0,0);i1=min(i1,fw-1)
   do j=max(j0,0),min(j1,fh-1)
    if(i1>=i0)pixels(j*fw+i0+1:j*fw+i1+1)=c
   end do
   return
  end if
  do j=j0,j1
   do i=i0,i1
    call pixel_raw(i,j,c,1d0)
   end do
  end do
 end subroutine
! @nativefn NR2-ANI-F0004

 subroutine frame_rect(x,y,w,h,c,wd)
  real(c_double),intent(in)::x,y,w,h,wd
  integer(c_int32_t),intent(in)::c
  call seg(x,y,x+w,y,c,wd);call seg(x+w,y,x+w,y+h,c,wd);call seg(x+w,y+h,x,y+h,c,wd);call seg(x,y+h,x,y,c,wd)
 end subroutine
! @nativefn NR2-ANI-F0011

 logical function is_prot(k)
  integer,intent(in)::k
  is_prot=k==1.or.k==2.or.k==8.or.k==9
 end function
! @nativefn NR2-THE-F0153

 function mix(a,b,t) result(c)
  integer(c_int32_t),intent(in)::a,b
  real(c_double),intent(in)::t
  integer(c_int32_t)::c
  integer::k,v(3)
  real(c_double)::u
  u=max(0d0,min(1d0,t))
  do k=1,3
   v(k)=nint(ibits(a,8*(k-1),8)*(1-u)+ibits(b,8*(k-1),8)*u)
  end do
  c=rgba(v(1),v(2),v(3),255)
 end function
! @nativefn NR2-ANI-F0002

 subroutine mv_clear()
  mv_np=0;mv_pk=0
 end subroutine
! @nativefn NR2-THE-F0160

 function mv_col_name() result(t)
  character(len=24)::t
  select case(mv_col)
  case(2)
   t='Colour: chain order'
  case(3)
   t='Colour: DNA distance'
  case(4)
   t='Colour: contacts'
  case default
   t='Colour: components'
  end select
 end function
! @nativefn NR2-THE-F0156

 subroutine mv_draw(x,y,w,h)
  real(c_double),intent(in)::x,y,w,h
  character(len=4),parameter::ids(4)=['8UCU','1RFF','1A3Q','1RM1']
  character(len=72),parameter::names(4)=[character(len=72):: &
   'DNA polymerase alpha, primer / template DNA', &
   'Tyrosyl-DNA phosphodiesterase 1 with DNA', &
   'NF-kappaB p52 homodimer bound to DNA', &
   'TBP / TFIIA on TATA-box DNA']
  integer::i,k,n(9),ncon,nif,yy,j
  real(c_double)::p(3),r,sx,sy,d,px,f
  integer(c_int32_t)::col
  logical::shown
  call mv_prepare()
  call box(x,y,w,h,rgba(10,7,13,255))
  call view_begin(x,y,w-330,h,mv_yaw,mv_pitch,mv_dist,1.0d0)
  n=0;ncon=0;nif=0
  do i=st_first(mv_si),st_last(mv_si)
   k=st_kind(i);n(k)=n(k)+1
   if(is_prot(k).and.mv_dna(i)<=mv_cut)ncon=ncon+1
   if(k==2)nif=nif+1
   mv_sz(i)=-1
   select case(mv_show)
   case(2)
    shown=is_prot(k)
   case(3)
    shown=.not.is_prot(k)
   case(4)
    shown=.not.is_prot(k).or.mv_dna(i)<=mv_cut.or.k==2
   case default
    shown=.true.
   end select
   if(.not.shown)cycle
   if(is_prot(k))then
    r=1.9d0
   else if(k==7)then
    r=1.6d0
   else
    r=1.15d0
   end if
   col=comp_col(i,k)
   f=real(i-st_first(mv_si),c_double)/max(1,st_last(mv_si)-st_first(mv_si))
   select case(mv_col)
   case(2)
    if(is_prot(k))col=rainbow(f)
   case(3)
    if(is_prot(k))col=mix(rgba(255,90,70,255),rgba(70,110,230,255),min(1d0,max(0d0,(mv_dna(i)-4)/26)))
    if(.not.is_prot(k))col=rgba(235,235,240,255)
   case(4)
    if(is_prot(k))then
     col=rgba(95,90,110,255);if(mv_dna(i)<=mv_cut)col=c_orange
    end if
   end select
   if(any(mv_pk(1:mv_np)==i))col=rgba(255,255,120,255)
   p=st_xyz(:,i)/10d0-mv_g
   if(mv_clip>0)then                       ! slice: front clipping plane through the molecule
    call to_depth(p,d)
    if(d<mv_dist-mv_rmax+2*mv_rmax*mv_clip)cycle
   end if
   call zsphere(p,r,col)
   call screen_of(p,sx,sy);mv_sx(i)=sx;mv_sy(i)=sy
   call to_depth(p,mv_sz(i))
  end do
  if(mv_np==2)call zline(st_xyz(:,mv_pk(1))/10d0-mv_g,st_xyz(:,mv_pk(2))/10d0-mv_g,rgba(255,255,120,255),1.6d0)
  call set_clip(0d0,0d0,1d4,1d4)
  ! analysis panel
  px=x+w-320
  call box(px,y+8,312d0,h-16,rgba(24,15,23,255));call frame_rect(px,y+8,312d0,h-16,c_purple,1d0)
  call txt('PDB '//ids(mv_si),px+12,y+20,c_orange)
  call txt(trim(names(mv_si)),px+12,y+44,c_ink)
  yy=nint(y)+80
  call txt('Composition (coordinate subset)',px+12,yy*1d0,c_cyan);yy=yy+24
  call txt('protein C-alpha  '//trim(inum(n(1)+n(2)+n(8)+n(9))),px+12,yy*1d0,c_ink);yy=yy+20
  call txt('nucleic-acid atoms '//trim(inum(n(3)+n(4))),px+12,yy*1d0,c_ink);yy=yy+20
  if(n(5)+n(6)+n(7)>0)then
   call txt('ligand / ion atoms '//trim(inum(n(5)+n(6)+n(7))),px+12,yy*1d0,c_ink);yy=yy+20
  end if
  yy=yy+10
  call txt('Shape',px+12,yy*1d0,c_cyan);yy=yy+24
  call txt('radius of gyration '//trim(num(mv_rg,1))//' A',px+12,yy*1d0,c_ink);yy=yy+20
  call txt('largest radius     '//trim(num(mv_rmax,1))//' A',px+12,yy*1d0,c_ink);yy=yy+30
  call txt('Protein-DNA interface',px+12,yy*1d0,c_cyan);yy=yy+24
  call txt('Naccess interface residues '//trim(inum(nif)),px+12,yy*1d0,c_ink);yy=yy+20
  call txt('C-alpha within '//trim(num(mv_cut,0))//' A of DNA: '//trim(inum(ncon)),px+12,yy*1d0,c_ink);yy=yy+20
  call txt('(cut-off with - / + buttons)',px+12,yy*1d0,c_purple);yy=yy+30
  call txt('Measure',px+12,yy*1d0,c_cyan);yy=yy+24
  if(mv_np==0)then
   call txt('Click an atom to select it.',px+12,yy*1d0,c_ink);yy=yy+20
  end if
  do j=1,mv_np
   call txt(trim(atom_name(mv_pk(j))),px+12,yy*1d0,rgba(255,255,120,255));yy=yy+20
  end do
  if(mv_np==2)then
   d=sqrt(sum((real(st_xyz(:,mv_pk(1)),c_double)-st_xyz(:,mv_pk(2)))**2))/10d0
   call txt('distance '//trim(num(d,1))//' A',px+12,yy*1d0,c_orange);yy=yy+20
  else if(mv_np==1)then
   if(is_prot(st_kind(mv_pk(1))))call txt('nearest DNA atom '//trim(num(mv_dna(mv_pk(1)),1))//' A',px+12,yy*1d0,c_ink)
   yy=yy+20
  end if
  if(mv_clip>0)call txt('Slice: front '//trim(num(100*mv_clip,0))//' % removed',px+12,y+h-144,c_orange)
  call txt('Drag: rotate   Wheel: zoom',px+12,y+h-124,c_purple)
  call txt('Click: select atom (two = distance)',px+12,y+h-104,c_purple)
  call txt('wwPDB data, CC0 1.0',px+12,y+h-84,c_purple)
 contains
  function inum(m) result(t)
   integer,intent(in)::m
   character(len=12)::t
   write(t,'(i0)')m
  end function
  function atom_name(i) result(t)
   integer,intent(in)::i
   character(len=60)::t
   select case(st_kind(i))
   case(1,2,8,9)
    t='protein C-alpha #'//trim(inum(i-st_first(mv_si)+1))
    if(st_kind(i)==2)t=trim(t)//' (interface)'
   case(3)
    t='DNA strand 1 atom #'//trim(inum(i-st_first(mv_si)+1))
   case(4)
    t='DNA strand 2 atom #'//trim(inum(i-st_first(mv_si)+1))
   case(5)
    t='dGTP atom'
   case(6)
    t='ddC / vanadate atom'
   case default
    t='Mg2+ ion'
   end select
  end function
  integer(c_int32_t) function rainbow(f)
   real(c_double),intent(in)::f
   if(f<.5d0)then
    rainbow=mix(rgba(70,110,230,255),rgba(80,210,120,255),f*2)
   else
    rainbow=mix(rgba(80,210,120,255),rgba(255,90,70,255),f*2-1)
   end if
  end function
  integer(c_int32_t) function comp_col(i,k)
   integer,intent(in)::i,k
   select case(k)
   case(1)
    comp_col=mix(rgba(150,110,200,255),rgba(90,150,255,255),real(i-st_first(mv_si),c_double)/max(1,st_last(mv_si)-st_first(mv_si)))
   case(2)
    comp_col=c_orange
   case(3)
    comp_col=c_cyan
   case(4)
    comp_col=rgba(255,150,200,255)
   case(5)
    comp_col=c_green
   case(6)
    comp_col=c_yellow
   case(8)
    comp_col=rgba(90,190,150,255)
   case(9)
    comp_col=rgba(235,235,240,255)
   case default
    comp_col=rgba(255,80,255,255)
   end select
  end function
 end subroutine
! @nativefn NR2-THE-F0157

 subroutine mv_open(si)
  integer,intent(in)::si
  mv_si=max(1,min(st_count,si));mv_np=0;mv_pk=0
  call mv_prepare()
  mv_dist=mv_rmax*2.0d0;mv_yaw=.6d0;mv_pitch=-.25d0;mv_clip=0
 end subroutine
! @nativefn NR2-THE-F0151

 subroutine mv_pick(x,y)
  ! Nearest drawn atom to the pointer (within 9 px, front-most wins); two picks give a distance.
  real(c_double),intent(in)::x,y
  integer::i,best
  real(c_double)::bz,d
  if(.not.allocated(mv_sx))return
  best=0;bz=1d30
  do i=st_first(mv_si),st_last(mv_si)
   if(mv_sz(i)<=0)cycle
   d=(mv_sx(i)-x)**2+(mv_sy(i)-y)**2
   if(d<81.and.mv_sz(i)<bz)then
    bz=mv_sz(i);best=i
   end if
  end do
  if(best==0)return
  if(mv_np>=2)mv_np=0
  mv_np=mv_np+1;mv_pk(mv_np)=best
 end subroutine
! @nativefn NR2-THE-F0159

 subroutine mv_prepare()
  ! Centre, radius of gyration, largest radius and, for every protein atom, the distance to
  ! the nearest nucleic-acid atom (angstrom).
  integer::i,j,n
  real(c_double)::d,q(3)
  if(mv_dsi==mv_si)return
  if(.not.allocated(mv_sx))allocate(mv_sx(st_n),mv_sy(st_n),mv_sz(st_n),mv_dna(st_n))
  mv_g=0;n=0
  do i=st_first(mv_si),st_last(mv_si)
   mv_g=mv_g+st_xyz(:,i)/10d0;n=n+1
  end do
  mv_g=mv_g/max(1,n);mv_rg=0;mv_rmax=0
  do i=st_first(mv_si),st_last(mv_si)
   d=sum((st_xyz(:,i)/10d0-mv_g)**2);mv_rg=mv_rg+d;mv_rmax=max(mv_rmax,sqrt(d))
  end do
  mv_rg=sqrt(mv_rg/max(1,n))
  do i=st_first(mv_si),st_last(mv_si)
   mv_dna(i)=1d9
   if(.not.is_prot(st_kind(i)))cycle
   q=st_xyz(:,i)/10d0
   do j=st_first(mv_si),st_last(mv_si)
    if(st_kind(j)/=3.and.st_kind(j)/=4)cycle
    d=sum((st_xyz(:,j)/10d0-q)**2)
    if(d<mv_dna(i))mv_dna(i)=d
   end do
   mv_dna(i)=sqrt(mv_dna(i))
  end do
  mv_dsi=mv_si
 end subroutine
! @nativefn NR2-THE-F0152

 function mv_show_name() result(t)
  character(len=24)::t
  select case(mv_show)
  case(2)
   t='Show: protein'
  case(3)
   t='Show: DNA + ligands'
  case(4)
   t='Show: interface'
  case default
   t='Show: all'
  end select
 end function
! @nativefn NR2-THE-F0155

 subroutine mv_tick(dt)
  real(c_double),intent(in)::dt
  if(mv_spin)mv_yaw=mv_yaw+.25d0*dt
 end subroutine
! @nativefn NR2-THE-F0154

 function num(v,d) result(s)
  real(c_double),intent(in)::v
  integer,intent(in)::d
  character(len=16)::s
  integer::q,sc,k
  character(len=16)::a
  sc=10**d;q=nint(abs(v)*sc);write(a,'(i0)')q/sc;s=trim(a)
  if(d>0)then
   write(a,'(i0)')mod(q,sc);k=len_trim(a)
   s=trim(s)//'.'//repeat('0',d-k)//trim(a)
  end if
  if(v<0.and.q>0)s='-'//trim(s)
 end function
! @nativefn NR2-ANI-F0013

 subroutine project(p,sx,sy,sz)
  ! world -> device pixel coordinates and depth
  real(c_double),intent(in)::p(3)
  real(c_double),intent(out)::sx,sy,sz
  real(c_double)::c(3)
  call to_cam(p,c);sz=max(1d-3,c(3))
  sx=(vx+vw/2+fcam*c(1)/sz)*render_scale;sy=(vy+vh/2-fcam*c(2)/sz)*render_scale
 end subroutine
! @nativefn NR2-THE-F0016

 function qaxis(ax,ang) result(q)
  real(c_double),intent(in)::ax(3),ang
  real(c_double)::q(4)
  q(1)=cos(ang/2);q(2:4)=ax/sqrt(sum(ax*ax))*sin(ang/2)
 end function
! @nativefn NR2-THE-F0012

 function qmul(a,b) result(c)
  real(c_double),intent(in)::a(4),b(4)
  real(c_double)::c(4)
  c(1)=a(1)*b(1)-a(2)*b(2)-a(3)*b(3)-a(4)*b(4)
  c(2)=a(1)*b(2)+a(2)*b(1)+a(3)*b(4)-a(4)*b(3)
  c(3)=a(1)*b(3)-a(2)*b(4)+a(3)*b(1)+a(4)*b(2)
  c(4)=a(1)*b(4)+a(2)*b(3)-a(3)*b(2)+a(4)*b(1)
 end function
! @nativefn NR2-THE-F0011

 function qrot(q,v) result(r)
  ! rotate v by unit quaternion q: r = q v q*
  real(c_double),intent(in)::q(4),v(3)
  real(c_double)::r(3),t(3)
  t=2*[q(3)*v(3)-q(4)*v(2),q(4)*v(1)-q(2)*v(3),q(2)*v(2)-q(3)*v(1)]
  r=v+q(1)*t+[q(3)*t(3)-q(4)*t(2),q(4)*t(1)-q(2)*t(3),q(2)*t(2)-q(3)*t(1)]
 end function
! @nativefn NR2-THE-F0013

 subroutine screen_of(p,sx,sy)
  ! world -> logical coordinates (for labels)
  real(c_double),intent(in)::p(3)
  real(c_double),intent(out)::sx,sy
  real(c_double)::z
  call project(p,sx,sy,z);sx=sx/render_scale;sy=sy/render_scale
 end subroutine
! @nativefn NR2-THE-F0017

 subroutine seg(x0,y0,x1,y1,c,wd)
  real(c_double),intent(in)::x0,y0,x1,y1,wd
  integer(c_int32_t),intent(in)::c
  call aa_line(x0,y0,x1,y1,c,wd,.false.,cb)
 end subroutine
! @nativefn NR2-ANI-F0008

 subroutine set_clip(x0,y0,x1,y1)
  real(c_double),intent(in)::x0,y0,x1,y1
  cb=[x0,y0,x1,y1]
 end subroutine
! ------------------------------------------------------------------ home banner
! @nativefn NR2-ANI-F0020

 subroutine to_cam(p,c)
  real(c_double),intent(in)::p(3)
  real(c_double),intent(out)::c(3)
  c=qrot(qcam,woff+wsc*p);c(3)=c(3)+dcam
 end subroutine
! @nativefn NR2-THE-F0015

 subroutine to_depth(p,z)
  real(c_double),intent(in)::p(3)
  real(c_double),intent(out)::z
  real(c_double)::c(3)
  call to_cam(p,c);z=c(3)
 end subroutine
! @nativefn NR2-THE-F0158

 subroutine txt(s,x,y,c)
  ! Glyphs are drawn at one device pixel per font pixel at render scale 2 and repeated
  ! (render_scale/2 times) at higher scales, so text keeps its size on the 4K views.
  character(len=*),intent(in)::s
  real(c_double),intent(in)::x,y
  integer(c_int32_t),intent(in)::c
  integer::i,g,xx,yy,advance,level,px,py,m,a,b
  advance=0;m=max(1,render_scale/2)
  do i=1,len_trim(s)
   g=glyph(iachar(s(i:i)))
   do yy=0,font_height-1
    do xx=0,font_width-1
     level=int(iand(shiftr(glyph_rows((g-1)*font_height+yy+1),2*xx),3_c_int64_t))
     if(level==0)cycle
     do a=0,m-1
      do b=0,m-1
       px=nint(x*render_scale)+advance+xx*m+a;py=nint(y*render_scale)+yy*m+b
       if(px<cb(1)*render_scale.or.px>cb(3)*render_scale.or.py<cb(2)*render_scale.or.py>cb(4)*render_scale)cycle
       call pixel_raw(px,py,c,level/3d0)
      end do
     end do
    end do
   end do
   advance=advance+glyph_advance(g)*m
  end do
 end subroutine
! @nativefn NR2-ANI-F0012

 subroutine view_begin(x,y,w,h,yaw,pitch,dist,fov)
  ! Viewport, orbit camera (yaw about y, then pitch about x) and an empty depth buffer.
  real(c_double),intent(in)::x,y,w,h,yaw,pitch,dist,fov
  integer::nw,nh
  vx=x;vy=y;vw=w;vh=h;dcam=dist;fcam=min(w,h)*fov
  qcam=qmul(qaxis([1d0,0d0,0d0],pitch),qaxis([0d0,1d0,0d0],yaw))
  lit=[-.45d0,.75d0,-.5d0];lit=lit/sqrt(sum(lit*lit))
  nw=nint(w*render_scale);nh=nint(h*render_scale)
  if(nw/=zw.or.nh/=zh)then
   if(allocated(zb))deallocate(zb)
   allocate(zb(nw,nh));zw=nw;zh=nh
  end if
  zx0=nint(x*render_scale);zy0=nint(y*render_scale);zb=1e30;woff=0;wsc=1
  call set_clip(x,y,x+w,y+h)
 end subroutine
! @nativefn NR2-THE-F0014

 subroutine zline(a,b,col,wd)
  ! Depth-tested 3-D line (bond, wire) drawn as small discs along its length.
  real(c_double),intent(in)::a(3),b(3),wd
  integer(c_int32_t),intent(in)::col
  real(c_double)::ax,ay,az,bx,by,bz,l,t,px,py,pz,r
  integer::k,n,i,j
  call project(a,ax,ay,az);call project(b,bx,by,bz)
  l=sqrt((bx-ax)**2+(by-ay)**2);n=max(1,int(l/1.5d0));r=wd*render_scale/2
  do k=0,n
   t=real(k,c_double)/n;px=ax+(bx-ax)*t;py=ay+(by-ay)*t;pz=az+(bz-az)*t
   do j=max(zy0,floor(py-r)),min(zy0+zh-1,ceiling(py+r))
    do i=max(zx0,floor(px-r)),min(zx0+zw-1,ceiling(px+r))
     if((i+.5d0-px)**2+(j+.5d0-py)**2>r*r)cycle
     if(pz-.5d0>=zb(i-zx0+1,j-zy0+1))cycle
     zb(i-zx0+1,j-zy0+1)=real(pz,4);call pixel_raw(i,j,col,1d0)
    end do
   end do
  end do
 end subroutine
! @nativefn NR2-THE-F0023

 subroutine zsphere(p,r,col,emit)
  ! Depth-correct shaded sphere impostor (radius r in world units).
  real(c_double),intent(in)::p(3),r
  integer(c_int32_t),intent(in)::col
  real(c_double),intent(in),optional::emit
  real(c_double)::c(3),sx,sy,sr,dx,dy,d2,nz,diff,spec,inten,zz,e
  integer::i,j,k,v(3)
  call to_cam(p,c);if(c(3)<r*wsc+1)return
  sx=(vx+vw/2+fcam*c(1)/c(3))*render_scale;sy=(vy+vh/2-fcam*c(2)/c(3))*render_scale
  sr=fcam*r*wsc/c(3)*render_scale
  e=0;if(present(emit))e=emit
  do j=max(zy0,floor(sy-sr)),min(zy0+zh-1,ceiling(sy+sr))
   do i=max(zx0,floor(sx-sr)),min(zx0+zw-1,ceiling(sx+sr))
    dx=(i+.5d0-sx)/sr;dy=(sy-(j+.5d0))/sr;d2=dx*dx+dy*dy
    if(d2>=1)cycle
    nz=sqrt(1-d2);zz=c(3)-r*wsc*nz
    if(zz>=zb(i-zx0+1,j-zy0+1))cycle
    zb(i-zx0+1,j-zy0+1)=real(zz,4)
    diff=max(0d0,lit(1)*dx+lit(2)*dy+(-lit(3))*nz);spec=max(0d0,-.25d0*dx+.35d0*dy+.9d0*nz)**30
    inten=min(1.3d0,.3d0+.7d0*diff+e)
    do k=1,3
     v(k)=nint(min(255d0,ibits(col,8*(k-1),8)*inten+200*spec))
    end do
    call pixel_raw(i,j,rgba(v(1),v(2),v(3),255),1d0)
   end do
  end do
 end subroutine
! @nativefn NR2-THE-F0022

 subroutine draw_molecule(si,c0,sc,qm,only_na,emit_iface,stride)
  ! Places PDB structure si (native_structure) in the current 3-D view: centre c0, scale sc
  ! (world units per angstrom), rotation qm. only_na draws just the nucleic acids and ligands.
  integer,intent(in)::si
  real(c_double),intent(in)::c0(3),sc,qm(4)
  logical,intent(in)::only_na
  real(c_double),intent(in)::emit_iface
  integer,intent(in),optional::stride
  real(c_double),save::gc(3,8,2)=0
  logical,save::have(8,2)=.false.
  real(c_double)::p(3),r,acc(3)
  integer::i,kd,m,cnt,st
  integer(c_int32_t)::col
  m=1;if(only_na)m=2
  if(.not.have(si,m))then
   acc=0;cnt=0
   do i=st_first(si),st_last(si)
    kd=st_kind(i)
    if(only_na.and.(kd==1.or.kd==2.or.kd==8.or.kd==9))cycle
    acc=acc+st_xyz(:,i)/10d0;cnt=cnt+1
   end do
   gc(:,si,m)=acc/max(1,cnt);have(si,m)=.true.
  end if
  st=1;if(present(stride))st=stride
  do i=st_first(si),st_last(si),st
   kd=st_kind(i)
   if(only_na.and.(kd==1.or.kd==2.or.kd==8.or.kd==9))cycle
   select case(kd)
   case(1)
    r=1.9d0;col=mix(rgba(150,110,200,255),rgba(90,150,255,255),real(i-st_first(si),c_double)/max(1,st_last(si)-st_first(si)))
   case(2)
    r=2.1d0;col=c_orange
   case(3)
    r=1.05d0;col=c_cyan
   case(4)
    r=1.05d0;col=rgba(255,150,200,255)
   case(5)
    r=1.2d0;col=c_green
   case(6)
    r=1.2d0;col=c_yellow
   case(8)
    r=1.9d0;col=rgba(90,190,150,255)
   case(9)
    r=1.9d0;col=rgba(235,235,240,255)
   case default
    r=1.6d0;col=rgba(255,80,255,255)
   end select
   p=c0+sc*qrot(qm,st_xyz(:,i)/10d0-gc(:,si,m))
   if(kd==2)then
    call zsphere(p,r*sc,col,emit=emit_iface)
   else
    call zsphere(p,r*sc,col)
   end if
  end do
 end subroutine
 subroutine molecule_icon(cx,cy,r,t)
  ! Logo mark: the template / primer DNA of PDB 8UCU with its incoming dGTP and Mg2+
  ! (real coordinates), turning inside a square of half-width r.
  real(c_double),intent(in)::cx,cy,r,t
  call view_begin(cx-r,cy-r,2*r,2*r,.6d0*t,-.2d0,62d0,1.0d0)
  call draw_molecule(logo_structure,[0d0,0d0,0d0],1d0,[1d0,0d0,0d0,0d0],.true.,0d0)
  call set_clip(0d0,0d0,1d4,1d4)
 end subroutine

end module
