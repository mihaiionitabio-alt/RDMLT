! SPDX-License-Identifier: GPL-3.0-only
! Original educational rasterizer; molecular shapes, sizes and timings are schematic.
! Level 1 (body): BodyParts3D skin/lungs/aortic arch + Z-Anatomy heart, vessels, lymphoid organs and node groups.
! Level 2 (cell): SimuCell3D packed-cell geometry + procedural molecules. No flow, binding or kinetics solver.
module prame_scene
 use iso_fortran_env, only: real64
 use iso_c_binding
 use r2_framebuffer
 use anatomy_mesh
 use anatomy_systems
 use pmhc_9pkv
 use cell_mesh
 implicit none
 real(c_double),save::scene_time=0,scene_yaw=0,scene_pitch=0,scene_zoom=1,scene_zoom_eff=1
 ! Depth coefficient is zero only while drawing the calibrated molecular view.
 real(real64),save::scene_perspective=.12_real64
 real(real64),parameter::scene_projection_gain=.44_real64
 ! r7: pan, so the view can be pushed continuously into the tumour site
 real(c_double),save::scene_px=0,scene_py=0
 ! r7: the zoom actually used for drawing; scene_zoom stays the user's own setting
 real(c_double),save::view_zoom_f=1
 integer,save::story_stage=1,recognition=1,abundance=2
 logical,save::scene_play=.true.,show_skin=.true.
 real(c_double),allocatable,target,save::depth(:)
 integer::vx=60,vy=230,vw=540,vh=370
 ! Screen anchors for labels written by the draw routines (logical pixels).
 ! Scene-object ids track the depth-winning pixels, including cached membranes.
 integer(c_int16_t),allocatable,target,save::story_ids(:),atlas_ids(:),cluster_ids(:)
 integer,save::story_part=0,story_selected=0,story_hover=0,story_label_box(4,128)=-1
 logical,save::story_collect=.false.,story_frame_valid=.false.,story_counted=.false.,story_visible(128)=.false.
 integer,save::story_stride=0
 integer,save::route_leg_now=1,micro_n=0
 real(c_double),save::tumour_sx=0,tumour_sy=0,tumour_sr=0
 real(c_double),save::micro_anchor(3,10)=0
 character(len=34),save::micro_name(10)=''
 ! Micro-view placement of the packed-cell cluster (computed once).
 real(c_double),save::cell_shift(3)=[1d0,0d0,0d0],cell_scale=.78d0,cell_face=0
 logical,save::cell_ready=.false.
 ! Index shared corners within each closed cell separately (packed neighbours may touch).
 integer,parameter,private::normal_slots=32749
 integer,save,private::corner_slot(3,cell_tri_n)
 real(real64),save,private::cell_normal(3,normal_slots)
 real(real64),save,private::packed_xyz(3,3,cell_tri_n)
 integer,save,private::rim_bounds(4)
 logical,save,private::measure_molecular_bounds=.false.
 integer,save,private::molecular_bounds(4)
 ! Zero is the empty pixel. Positive IDs index observed C-alpha residues.
 integer(c_int16_t),allocatable,save,private::molecular_ids(:)
 integer,save,private::pick_width=0,previous_bounds(4)=[1,0,1,0],drawn_residue=0
 integer,save::focus_chain=0,focus_residue=0,focus_hover=0
 integer,save::focus_segment=0,segment_first(pmhc_n)=0,segment_last(pmhc_n)=0
 logical,save,private::segments_ready=.false.



 ! Examination records use the original, centered normalized coordinate frame.
 integer,parameter::exam_max=24
 integer,save::exam_mode=0,exam_plane=0,exam_visibility(3)=0,exam_n=0,exam_version=1
 integer,save::exam_residue_vis(pmhc_n)=-1
 integer,save::exam_kind(exam_max)=0,exam_count(exam_max)=0,exam_ids(3,exam_max)=0
 real(real64),save::exam_xyz(3,3,exam_max)=0,exam_offset=0,exam_explode=0,exam_normal(3)=0
 real(real64),save::exam_origin(2)=0,exam_scale=1,exam_axes(3,3)=0,exam_lift(3)=0
 ! Original mesh units, using the five decimal places of the bundled geometry.
 integer,parameter,private::contact_bin=14000
 real(real64),parameter,private::contact_strength=.18_real64
 ! Shared colour material, in world axes; all light factors are dimensionless.
 real(real64),parameter,private::world_key(3)=[-.36_real64,-.80_real64,.48_real64]
 real(real64),parameter,private::ambient_floor(3)=[.24_real64,.24_real64,.30_real64]
 real(real64),parameter,private::sky_fill(3)=[.22_real64,.25_real64,.24_real64],key_gain=.57_real64
 real(real64),parameter,private::haze_rgb(3)=[13._real64,9._real64,16._real64],haze_max=.22_real64
 real(real64),save,private::contact_transmission(normal_slots)=1
 real(c_double),save::micro_mid=0
 ! Static-geometry cache (pixels + depth of a viewport) for the body and the cell panel.
 integer(c_int32_t),allocatable,target,save::cache_pix1(:),cache_pix2(:)
 real(c_double),allocatable,target,save::cache_dep1(:),cache_dep2(:)
 real(c_double),save::cache_key1(14)=-1d30,cache_key2(14)=-1d30
 integer,parameter::ribbon_subdivisions=4,ribbon_max=pmhc_n*(ribbon_subdivisions+1)
 real(real64),save::ribbon_path(3,ribbon_max),ribbon_across(3,ribbon_max),ribbon_half(ribbon_max)
 integer,save::ribbon_atom(ribbon_max),ribbon_group(ribbon_max),ribbon_count=0
 logical,save::ribbon_start(ribbon_max)=.false.
 interface
  function scene_copy_bytes(dst,src,n) bind(c,name='memcpy') result(address)
   import c_ptr,c_size_t
   type(c_ptr),value::dst,src
   integer(c_size_t),value::n
   type(c_ptr)::address
  end function
 end interface
contains
 ! Orthographic inverse of scene_project. X and Y use physical framebuffer
 ! pixels; depth is the signed camera coordinate. Axes are orthonormal.
 subroutine capture_exam_projection()
  real(real64)::cy,sy,cp,sp,delta(3)
  integer::i
  cy=cos(scene_yaw);sy=sin(scene_yaw);cp=cos(scene_pitch);sp=sin(scene_pitch)
  exam_axes(:,1)=[cy,sy*cp,-sy*sp]
  exam_axes(:,2)=[0._real64,-sp,-cp]
  exam_axes(:,3)=[-sy,cy*cp,-cy*sp]
  exam_scale=vh*scene_projection_gain*scene_zoom_eff*render_scale
  exam_origin=render_scale*[vx+.5_real64*vw+scene_px,vy+.5_real64*vh+scene_py]
  delta=0
  do i=340,348
   delta=delta+pmhc_point(:,i)/9._real64
  end do
  do i=1,251
   delta=delta-pmhc_point(:,i)/251._real64
  end do
  exam_lift=delta/max(1.e-12_real64,norm2(delta))
 end subroutine
 function exam_world(x,y,z) result(p)
  real(real64),intent(in)::x,y,z
  real(real64)::p(3)
  p=exam_axes(:,1)*((x-exam_origin(1))/exam_scale)+exam_axes(:,2)*((y-exam_origin(2))/exam_scale)+exam_axes(:,3)*z
 end function
 function exam_shift(id) result(delta)
  integer,intent(in)::id
  real(real64)::delta(3)
  delta=0
  if(id>=pmhc_first(3).and.id<=pmhc_n)delta=exam_lift*exam_explode*.85_real64
 end function
 integer function exam_effective(id) result(vis)
  integer,intent(in)::id
  integer::g
  vis=0;g=molecule_chain(id)
  if(g==0)return
  vis=exam_visibility(g)
  if(vis/=2.and.exam_residue_vis(id)>=0)vis=exam_residue_vis(id)
 end function
 logical function exam_accept(x,y,z) result(accepted)
  real(real64),intent(in)::x,y,z
  integer,parameter::bayer(4,4)=reshape([0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],[4,4])
  integer::g
  real(real64)::p(3)
  accepted=.true.;g=molecule_chain(drawn_residue)
  if(g==0)return
  select case(exam_effective(drawn_residue))
  case(1);accepted=bayer(mod(int(x),4)+1,mod(int(y),4)+1)<4
  case(2);accepted=.false.
  end select
  if(accepted.and.exam_plane>0)then
   p=exam_world(x,y,z);accepted=dot_product(p,exam_normal)<=exam_offset
  end if
 end function
 subroutine exam_record(id,p)
  integer,intent(in)::id
  real(real64),intent(in)::p(3)
  integer::j,k,needed
  if(exam_mode<1.or.exam_mode>3)return
  needed=merge(3,merge(2,1,exam_mode==1),exam_mode==2)
  j=exam_n
  if(j>0)then
   if(exam_kind(j)/=exam_mode.or.exam_count(j)>=needed)j=0
  end if
  if(j==0)then
   if(exam_n==exam_max)return
   exam_n=exam_n+1;j=exam_n;exam_kind(j)=exam_mode;exam_count(j)=0
   exam_ids(:,j)=0;exam_xyz(:,:,j)=0
  end if
  k=exam_count(j)+1;exam_count(j)=k;exam_ids(k,j)=id;exam_xyz(:,k,j)=p
  exam_version=exam_version+1
 end subroutine
 function exam_value(kind,n,points) result(value)
  integer,intent(in)::kind,n
  real(real64),intent(in)::points(3,3)
  real(real64)::value,u(3),v(3),len
  value=-1
  if(kind==1.and.n==2)value=norm2(points(:,2)-points(:,1))*pmhc_radius_angstrom
  if(kind==2.and.n==3)then
   u=points(:,1)-points(:,2);v=points(:,3)-points(:,2);len=norm2(u)*norm2(v)
   if(len>1.e-12_real64)value=atan2(norm2(pmhc_cross(u,v)),dot_product(u,v))*180._real64/acos(-1._real64)
  end if
 end function
 subroutine exam_hit(x,y,caliper)
  integer,intent(in)::x,y
  logical,intent(in)::caliper
  integer::i,id,nearest
  real(real64)::p(3),dx,dy,z,distance2,nearest_distance2
  ! The visible crosshairs reference deposited C-alpha centres. Other picks
  ! use rasterized surface depth, then undo the illustrative peptide lift.
  if(caliper)then
   nearest=0;nearest_distance2=huge(1._real64)
   do i=1,size(pmhc_caliper)
    id=pmhc_caliper(i)
    if(exam_effective(id)==2)cycle
    p=pmhc_point(:,id)
    if(exam_plane>0.and.dot_product(p,exam_normal)>exam_offset)cycle
    dx=exam_origin(1)+exam_scale*dot_product(p,exam_axes(:,1))-x
    dy=exam_origin(2)+exam_scale*dot_product(p,exam_axes(:,2))-y
    distance2=dx*dx+dy*dy
    ! Strict comparison keeps the authored order on an exact screen-space tie.
    if(distance2<=(6*render_scale)**2.and.distance2<nearest_distance2)then
     nearest=id;nearest_distance2=distance2
    end if
   end do
   if(nearest>0)then
    call exam_record(nearest,pmhc_point(:,nearest));return
   end if
  end if
  id=pick_molecular_pixel(x,y);if(id==0)return
  z=depth(y*pick_width+x+1)
  p=exam_world(real(x,real64),real(y,real64),z)-exam_shift(id)
  call exam_record(id,p)
 end subroutine
 subroutine scene_project(p,x,y,z)
  real(c_double),intent(in)::p(3)
  real(c_double),intent(out)::x,y,z
  real(c_double)::a,b,c,f,q2,q3
  real(real64)::pt(3)
  pt=p
  if(measure_molecular_bounds.and.drawn_residue>=pmhc_first(3))pt=pt+exam_shift(drawn_residue)
  q2=cos(scene_pitch)*pt(2)-sin(scene_pitch)*pt(3);q3=sin(scene_pitch)*pt(2)+cos(scene_pitch)*pt(3)
  a=cos(scene_yaw)*pt(1)+sin(scene_yaw)*q2
  b=-sin(scene_yaw)*pt(1)+cos(scene_yaw)*q2
  c=q3;z=b;f=1d0/(1d0+b*scene_perspective)
  x=vx+vw*.5d0+scene_px+a*vh*scene_projection_gain*scene_zoom_eff*f;y=vy+vh*.5d0+scene_py-c*vh*scene_projection_gain*scene_zoom_eff*f
 end subroutine
 ! r7: pans so that point p lands on the centre of the viewport, blended by t (0 = no pan).
 subroutine set_view_zoom(z)
  real(c_double),intent(in)::z
  view_zoom_f=max(.2d0,min(40d0,z));scene_zoom_eff=view_zoom_f
 end subroutine
 subroutine scene_centre_on(p,t)
  real(c_double),intent(in)::p(3),t
  real(c_double)::x,y,z,sx,sy
  sx=scene_px;sy=scene_py;scene_px=0;scene_py=0
  call scene_project(p,x,y,z)
  scene_px=t*(vx+vw*.5d0-x);scene_py=t*(vy+vh*.5d0-y)
 end subroutine
 subroutine ensure_scene_depth()
  if(allocated(depth))then
   if(size(depth)/=fw*fh)deallocate(depth)
  end if
  if(.not.allocated(depth))allocate(depth(fw*fh))
 end subroutine
 subroutine scene_clear_depth()
  integer::i,left,right,top,bottom,first
  type(c_ptr)::address
  call ensure_scene_depth()
  left=max(0,vx*render_scale);right=min(fw,(vx+vw)*render_scale)
  top=max(0,vy*render_scale);bottom=min(fh,(vy+vh)*render_scale)
  if(left>=right.or.top>=bottom)return
  first=top*fw+left+1
  depth(first:first+right-left-1)=1d30
  do i=top+1,bottom-1
   address=scene_copy_bytes(c_loc(depth(i*fw+left+1)),c_loc(depth(first)),8_c_size_t*(right-left))
  end do
 end subroutine
 subroutine begin_story_parts()
  if(allocated(story_ids))then
   if(size(story_ids)/=fw*fh)deallocate(story_ids)
  end if
  if(.not.allocated(story_ids))allocate(story_ids(fw*fh))
  story_ids=0;story_stride=fw;story_label_box=-1;story_part=0
  story_frame_valid=.true.;story_collect=.true.;story_counted=.false.
 end subroutine
 integer function story_at_pixel(x,y) result(id)
  integer,intent(in)::x,y
  integer::i
  id=0
  if(.not.story_frame_valid.or.x<0.or.y<0.or.x>=fw.or.y>=fh)return
  do i=1,size(story_label_box,2)
   if(story_label_box(1,i)<0)cycle
   if(x<story_label_box(1,i).or.x>story_label_box(3,i))cycle
   if(y<story_label_box(2,i).or.y>story_label_box(4,i))cycle
   id=i;return
  end do
  id=int(story_ids(y*story_stride+x+1))
 end function
 logical function story_has_part(id) result(visible)
  integer,intent(in)::id
  integer::i,j
  visible=.false.
  if(.not.story_frame_valid.or.id<1.or.id>size(story_visible))return
  if(.not.story_counted)then
   story_visible=story_label_box(1,:)>=0
   do i=1,size(story_ids)
    j=int(story_ids(i))
    if(j>0)story_visible(j)=.true.
   end do
   story_counted=.true.
  end if
  visible=story_visible(id)
 end function
 subroutine shade_story_selection()
  integer::x,y,k,id
  integer(c_int32_t)::col
  if((story_selected<=0.and.story_hover<=0).or..not.story_collect)return
  do y=max(0,vy*render_scale),min(fh-1,(vy+vh)*render_scale-1)
   do x=max(0,vx*render_scale),min(fw-1,(vx+vw)*render_scale-1)
    k=y*fw+x+1;id=int(story_ids(k))
    if(id==0)cycle
    if(story_selected>0.and.id/=story_selected.and.id/=story_hover)then
     col=pixels(k)
     pixels(k)=rgba(8+ibits(col,0,8)/3,7+ibits(col,8,8)/3,11+ibits(col,16,8)/3,255)
    else if((id==story_hover.or.id==story_selected).and.x>0.and.x<fw-1.and.y>0.and.y<fh-1)then
     if(story_ids(k-1)/=id.or.story_ids(k+1)/=id.or.story_ids(k-fw)/=id.or.story_ids(k+fw)/=id) &
       pixels(k)=merge(rgba(185,248,255,255),rgba(255,195,120,255),id==story_hover)
    end if
   end do
  end do
 end subroutine
 subroutine scene_dot(x,y,z,col)
  integer,intent(in)::x,y
  real(c_double),intent(in)::z
  integer(c_int32_t),intent(in)::col
  integer::k
  if(x<vx*render_scale.or.x>=(vx+vw)*render_scale.or.y<vy*render_scale.or.y>=(vy+vh)*render_scale)return
  if(x<0.or.y<0.or.x>=fw.or.y>=fh)return
  k=y*fw+x+1
  if(z<depth(k))then
   if(measure_molecular_bounds)then
    if(.not.exam_accept(real(x,real64),real(y,real64),z))return
   end if
   depth(k)=z;pixels(k)=col
   if(story_collect)story_ids(k)=int(story_part,c_int16_t)
    if(measure_molecular_bounds)molecular_ids(k)=int(drawn_residue,c_int16_t)
  end if
 end subroutine
 function shade_col(col,shade) result(lit)
  integer(c_int32_t),intent(in)::col
  real(c_double),intent(in)::shade
  integer(c_int32_t)::lit
  lit=rgba(min(255,nint(ibits(col,0,8)*shade)),min(255,nint(ibits(col,8,8)*shade)),min(255,nint(ibits(col,16,8)*shade)),255)
 end function
 ! A screen-space illustration confined to visible molecular geometry. True
 ! camera depth is sampled in normalized model units. Colour multipliers are
 ! perceptual aids, independent of atom identity, kinetics and metric rulers.
 pure integer function molecule_chain(id) result(chain)
  integer,intent(in)::id
  chain=0
  if(id<1.or.id>pmhc_n)return
  chain=1
  if(id>=pmhc_first(2))chain=2
  if(id>=pmhc_first(3))chain=3
 end function
 subroutine prepare_focus_segments()
  integer::g,i,j
  if(segments_ready)return
  do g=1,2
   i=pmhc_first(g)
   do while(i<=pmhc_last(g))
    j=i
    if(pmhc_ss(i)>0)then
     do while(j<pmhc_last(g))
      if(pmhc_ss(j+1)/=pmhc_ss(i).or.pmhc_residue(j+1)/=pmhc_residue(j)+1)exit
      j=j+1
     end do
     if(j>i)then
      segment_first(i:j)=i;segment_last(i:j)=j
     end if
    end if
    i=j+1
   end do
  end do
  segments_ready=.true.
 end subroutine
 integer function pick_molecular_pixel(x,y) result(id)
  integer,intent(in)::x,y
  id=0
  if(.not.allocated(molecular_ids))return
  if(x<previous_bounds(1).or.x>previous_bounds(2).or.y<previous_bounds(3).or.y>previous_bounds(4))return
  id=int(molecular_ids(y*pick_width+x+1))
 end function
 subroutine leave_molecular_pick()
  if(allocated(molecular_ids))deallocate(molecular_ids)
  previous_bounds=[1,0,1,0];pick_width=0
  drawn_residue=0;focus_chain=0;focus_segment=0;focus_residue=0;focus_hover=0
 end subroutine
 subroutine begin_molecular_depth()
  integer::y,i
  if(allocated(molecular_ids))then
   if(size(molecular_ids)/=fw*fh.or.pick_width/=fw)then
    deallocate(molecular_ids)
    previous_bounds=[1,0,1,0]
   end if
  end if
  if(.not.allocated(molecular_ids))then
   allocate(molecular_ids(fw*fh));molecular_ids=0
  else
   do y=previous_bounds(3),previous_bounds(4)
    i=y*fw
    molecular_ids(i+previous_bounds(1)+1:i+previous_bounds(2)+1)=0
   end do
  end if
  call prepare_focus_segments()
  pick_width=fw;drawn_residue=0
  call capture_exam_projection()
  measure_molecular_bounds=.true.
  molecular_bounds=[fw,-1,fh,-1]
 end subroutine
 subroutine include_molecular_bounds(l,r,t,b)
  integer,intent(in)::l,r,t,b
  molecular_bounds=[min(l,molecular_bounds(1)),max(r,molecular_bounds(2)), &
                    min(t,molecular_bounds(3)),max(b,molecular_bounds(4))]
 end subroutine
 subroutine finish_molecular_depth()
  integer::l,r,t,b,vl,vr,vt,vb,x,y,k,j,d,id,chain
  integer::step(4),near_step(4)
  real(real64)::z,gap,block,shade
  logical::edge,hover_edge
  measure_molecular_bounds=.false.
  vl=max(0,vx*render_scale);vr=min(fw-1,(vx+vw)*render_scale-1)
  vt=max(0,vy*render_scale);vb=min(fh-1,(vy+vh)*render_scale-1)
  l=max(vl,molecular_bounds(1));r=min(vr,molecular_bounds(2))
  t=max(vt,molecular_bounds(3));b=min(vb,molecular_bounds(4))
  previous_bounds=[l,r,t,b]
  ! A fixed model-space neighbourhood projects to a bounded screen radius.
  d=max(1,min(10,nint(.018_real64*vh*scene_projection_gain*scene_zoom_eff*render_scale)))
  step=[-d,d,-d*fw,d*fw];near_step=[-1,1,-fw,fw]
  do y=t,b
   do x=l,r
    k=y*fw+x+1;z=depth(k)
    if(z>=1.e29_real64)cycle
    block=0;edge=.false.
    if(x>=vl+d.and.x<=vr-d.and.y>=vt+d.and.y<=vb-d)then
     do j=1,4
      edge=edge.or.depth(k+near_step(j))>=1.e29_real64
      gap=z-depth(k+step(j))
      ! Reject coplanar noise and disconnected far layers. Background never
      ! occludes, and opposing sides use the same immutable depth samples.
      if(gap>.008_real64.and.gap<.15_real64)then
       block=block+min(1._real64,(gap-.008_real64)/.024_real64)*min(1._real64,(.15_real64-gap)/.06_real64)
      end if
     end do
    end if
    shade=1._real64-.035_real64*block-.07_real64*max(0._real64,min(1._real64,(z+1._real64)/2._real64))
    if(edge)shade=shade*.90_real64
    id=int(molecular_ids(k));chain=molecule_chain(id)
    if(focus_chain>0.and.chain/=focus_chain)shade=shade*.28_real64
    if(focus_segment>0.and.id>0)then
     if(segment_first(id)/=focus_segment.and.chain==focus_chain)shade=shade*.55_real64
    end if
    if(focus_residue>0.and.chain==focus_chain.and.id/=focus_residue)shade=shade*.52_real64
    hover_edge=.false.
    if(focus_hover>0.and.id==focus_hover.and.x>vl.and.x<vr.and.y>vt.and.y<vb)then
     do j=1,4
      if(molecular_ids(k+near_step(j))/=id)hover_edge=.true.
     end do
    end if
    if(hover_edge)then
     pixels(k)=rgba(248,246,218,255)
    else
     pixels(k)=shade_col(pixels(k),shade)
    end if
   end do
  end do
 end subroutine
 subroutine scene_triangle(t,col,wire)
  real(c_double),intent(in)::t(3,3)
  integer(c_int32_t),intent(in)::col
  logical,intent(in)::wire
  real(c_double)::x(3),y(3),z(3)
  integer::j
  if(wire)then
   do j=1,3
    call scene_project(t(:,j),x(j),y(j),z(j))
   end do
   do j=1,3
    call aa_line(x(j),y(j),x(mod(j,3)+1),y(mod(j,3)+1),col,.55d0,.false.,[real(vx,c_double),real(vy,c_double),real(vx+vw,c_double),real(vy+vh,c_double)])
   end do
   return
  end if
  call scene_fill(t,col,0)
 end subroutine
 ! mode 0: opaque; mode 1: screen-door (every second pixel) so structures behind stay visible.
 subroutine scene_fill(t,col,mode,vertex_rgb,owner)
  real(c_double),intent(in)::t(3,3)
  integer(c_int32_t),intent(in)::col
  integer,intent(in)::mode
  real(real64),optional,intent(in)::vertex_rgb(3,3)
  integer,optional,intent(in)::owner
  real(c_double)::x(3),y(3),z(3),a,b,c,d,xx,yy,normal(3),u(3),v(3),shade,lv(3),zz
  real(real64)::left,right,edge_x,rx,gx,bx,ca,cb,ay,by
  integer::j,j2,ix,iy,lx,hx,ly,hy,lo,hi,k,start,step
  integer(c_int32_t)::lit,tag
  do j=1,3
   call scene_project(t(:,j),x(j),y(j),z(j))
  end do
  x=x*render_scale;y=y*render_scale
  if(measure_molecular_bounds)then
   x=x+.5_real64;y=y+.5_real64
  end if
  d=(y(2)-y(3))*(x(1)-x(3))+(x(3)-x(2))*(y(1)-y(3));if(abs(d)<.01d0)return
  lit=col
  if(.not.present(vertex_rgb))then
   u=t(:,2)-t(:,1);v=t(:,3)-t(:,1)
   normal=[u(2)*v(3)-u(3)*v(2),u(3)*v(1)-u(1)*v(3),u(1)*v(2)-u(2)*v(1)]
   normal=normal/max(1d-12,sqrt(sum(normal**2)))
   lv=[-sin(scene_yaw)*.35d0-cos(scene_yaw)*.0d0,-cos(scene_yaw)*.8d0,.48d0]
   shade=.32d0+.68d0*abs(sum(normal*lv))/sqrt(sum(lv**2))
   lit=shade_col(col,shade)
  end if
  lx=max(0,vx*render_scale,int(minval(x)));hx=min(fw-1,(vx+vw)*render_scale-1,ceiling(maxval(x)))
  ly=max(0,vy*render_scale,int(minval(y)));hy=min(fh-1,(vy+vh)*render_scale-1,ceiling(maxval(y)))
  if(measure_molecular_bounds)call include_molecular_bounds(lx,hx,ly,hy)
  tag=int(z'FF000000',c_int32_t)
  if(present(owner))then
   tag=shiftl(int(owner,c_int32_t),24)
   rim_bounds=[min(rim_bounds(1),lx),max(rim_bounds(2),hx),min(rim_bounds(3),ly),max(rim_bounds(4),hy)]
  end if
  ca=y(2)-y(3);cb=y(3)-y(1)
  step=1;if(mode==1)step=2
  do iy=ly,hy
   yy=iy+.5d0
   ! Conservative scanline clipping. Retain the original barycentric edge and
   ! rounding tests at pixel centres so shared edges use the same coverage rule.
   left=huge(left);right=-left
   do j=1,3
    j2=mod(j,3)+1
    if(yy<min(y(j),y(j2)).or.yy>max(y(j),y(j2)))cycle
    if(abs(y(j2)-y(j))<tiny(yy))then
     left=min(left,x(j),x(j2));right=max(right,x(j),x(j2));cycle
    end if
    edge_x=x(j)+(yy-y(j))*(x(j2)-x(j))/(y(j2)-y(j))
    left=min(left,edge_x);right=max(right,edge_x)
   end do
   if(right<left)cycle
   lo=max(lx,floor(left)-1);hi=min(hx,ceiling(right)+1)
   start=lo
   if(mode==1)start=lo+mod(lo+iy,2)
   ay=(x(3)-x(2))*(yy-y(3));by=(x(1)-x(3))*(yy-y(3))
   do ix=start,hi,step
    xx=ix+.5d0-x(3)
    a=(ca*xx+ay)/d;b=(cb*xx+by)/d;c=1-a-b
    if(min(a,b,c)<0)cycle
    k=iy*fw+ix+1;zz=a*z(1)+b*z(2)+c*z(3)
    if(zz>=depth(k))cycle
    if(measure_molecular_bounds)then
     if(.not.exam_accept(real(ix,real64),real(iy,real64),zz))cycle
    end if
    if(present(vertex_rgb))then
     rx=a*vertex_rgb(1,1)+b*vertex_rgb(1,2)+c*vertex_rgb(1,3)
     gx=a*vertex_rgb(2,1)+b*vertex_rgb(2,2)+c*vertex_rgb(2,3)
     bx=a*vertex_rgb(3,1)+b*vertex_rgb(3,2)+c*vertex_rgb(3,3)
     lit=ior(tag,ior(nint(rx),ior(shiftl(nint(gx),8),shiftl(nint(bx),16))))
    end if
    depth(k)=zz;pixels(k)=lit
    if(story_collect)story_ids(k)=int(story_part,c_int16_t)
    if(measure_molecular_bounds)molecular_ids(k)=int(drawn_residue,c_int16_t)
   end do
  end do
 end subroutine
 subroutine scene_sphere(p,r,col)
  real(c_double),intent(in)::p(3),r
  integer(c_int32_t),intent(in)::col
  call scene_sphere_mode(p,r,col,0)
 end subroutine
 ! Mode 1 draws a screen-door cutaway. Mode 2 lights the opaque teal membrane in world space.
 subroutine scene_sphere_mode(p,r,col,mode)
  real(c_double),intent(in)::p(3),r
  integer(c_int32_t),intent(in)::col
  integer,intent(in)::mode
  real(c_double)::cx,cy,cz,rr,dx,dy,dz,shade,zz
  integer::x,y,k,red,green,blue,left,right,step,start
  real(real64)::key_axis(3),world_z(3),cos_yaw,sy,cpitch,spitch,key_row,up_row,up,key,fade
  real(real64)::cr,cg,cb,base(3),floor_rgb(3),sky_rgb(3),key_rgb(3),clear,gap,contact_range
  if(mode==2)then
   ! Rotate two lighting axes once. Each analytic normal is (dx,dy,dz) in
   ! screen-right, screen-down and camera-facing directions respectively.
   cos_yaw=cos(scene_yaw);sy=sin(scene_yaw);cpitch=cos(scene_pitch);spitch=sin(scene_pitch)
   key_axis(1)=dot_product(world_key,[cos_yaw,sy*cpitch,-sy*spitch])
   key_axis(2)=dot_product(world_key,[0._real64,-spitch,-cpitch])
   key_axis(3)=dot_product(world_key,[sy,-cos_yaw*cpitch,cos_yaw*spitch])
   world_z=[-sy*spitch,-cpitch,cos_yaw*spitch]
  end if
  call scene_project(p,cx,cy,cz);rr=r*vh*scene_projection_gain*scene_zoom_eff/(1+cz*scene_perspective)*render_scale
  rr=max(rr,1.2d0)
  cx=cx*render_scale;cy=cy*render_scale
  red=ibits(col,0,8);green=ibits(col,8,8);blue=ibits(col,16,8)
  if(mode==2)then
   base=real([red,green,blue],real64)
   contact_range=.20_real64*r
   floor_rgb=base*ambient_floor;sky_rgb=base*sky_fill;key_rgb=base*key_gain
  end if
  left=max(0,vx*render_scale,int(cx-rr));right=min(fw-1,(vx+vw)*render_scale-1,int(cx+rr))
  if(measure_molecular_bounds)call include_molecular_bounds(left,right,int(cy-rr),ceiling(cy+rr))
  step=1;if(mode==1)step=2
  do y=max(0,vy*render_scale,int(cy-rr)),min(fh-1,(vy+vh)*render_scale-1,int(cy+rr))
   dy=(y-cy)/rr;start=left
   if(mode==2)then
    key_row=dy*key_axis(2);up_row=dy*world_z(2)
   end if
   if(mode==1)start=left+mod(left+y,2)
   do x=start,right,step
    dx=(x-cx)/rr;if(dx*dx+dy*dy>1)cycle
    dz=sqrt(max(0d0,1-dx*dx-dy*dy));zz=cz-r*dz;k=y*fw+x+1
    if(zz>=depth(k))cycle
    if(measure_molecular_bounds)then
     if(.not.exam_accept(real(x,real64),real(y,real64),zz))cycle
    end if
    if(mode==2)then
     key=max(0._real64,dx*key_axis(1)+key_row+dz*key_axis(3))
     up=.5_real64*(1+dx*world_z(1)+up_row+dz*world_z(3))
     fade=haze_max*max(0._real64,min(1._real64,(zz+.5_real64)/1.5_real64))
     clear=1-fade
     ! At a grazing silhouette, only neighbouring geometry close behind this
     ! membrane dims its ambient fill. This is a geometric illustration of
     ! occlusion; it never alters depth, fluorescence or sampled coordinates.
     if(dz<.35_real64)then
      gap=depth(k)-zz
      if(gap<contact_range)up=up*(1._real64-.55_real64*(1._real64-dz/.35_real64)*(1._real64-gap/contact_range))
     end if
     cr=(floor_rgb(1)+up*sky_rgb(1)+key*key_rgb(1))*clear+fade*haze_rgb(1)
     cg=(floor_rgb(2)+up*sky_rgb(2)+key*key_rgb(2))*clear+fade*haze_rgb(2)
     cb=(floor_rgb(3)+up*sky_rgb(3)+key*key_rgb(3))*clear+fade*haze_rgb(3)
     pixels(k)=ior(int(z'FF000000',c_int32_t),ior(nint(min(255._real64,cr)),ior(shiftl(nint(min(255._real64,cg)),8),shiftl(nint(min(255._real64,cb)),16))))
    else
     shade=.17d0+.83d0*max(0d0,(-dx*.3d0-dy*.4d0+dz*.86d0))
     pixels(k)=ior(int(z'FF000000',c_int32_t),ior(nint(red*shade),ior(shiftl(nint(green*shade),8),shiftl(nint(blue*shade),16))))
    end if
    depth(k)=zz
    if(story_collect)story_ids(k)=int(story_part,c_int16_t)
    if(measure_molecular_bounds)molecular_ids(k)=int(drawn_residue,c_int16_t)
   end do
  end do
 end subroutine
 ! Depth-tested capsule (vessel or molecular rod) of world radius r between a and b.
 subroutine scene_segment(a,b,r,col)
  real(c_double),intent(in)::a(3),b(3),r
  integer(c_int32_t),intent(in)::col
  real(c_double)::ax,ay,az,bx,by,bz,rr,dx,dy,l2,t,px,py,q,dz,zz,shade
  integer::x,y
  call scene_project(a,ax,ay,az);call scene_project(b,bx,by,bz)
  ax=ax*render_scale;ay=ay*render_scale;bx=bx*render_scale;by=by*render_scale
  rr=max(1.1d0,r*vh*scene_projection_gain*scene_zoom_eff/(1+.5d0*(az+bz)*scene_perspective)*render_scale)
  if(measure_molecular_bounds)call include_molecular_bounds(int(min(ax,bx)-rr),ceiling(max(ax,bx)+rr), &
      int(min(ay,by)-rr),ceiling(max(ay,by)+rr))
  dx=bx-ax;dy=by-ay;l2=max(1d-9,dx*dx+dy*dy)
  do y=max(vy*render_scale,int(min(ay,by)-rr)),min((vy+vh)*render_scale-1,int(max(ay,by)+rr))
   do x=max(vx*render_scale,int(min(ax,bx)-rr)),min((vx+vw)*render_scale-1,int(max(ax,bx)+rr))
    t=max(0d0,min(1d0,((x-ax)*dx+(y-ay)*dy)/l2));px=ax+t*dx-x;py=ay+t*dy-y
    q=(px*px+py*py)/(rr*rr);if(q>1)cycle
    dz=sqrt(1-q);zz=az+t*(bz-az)-r*dz;shade=.25d0+.75d0*dz
    call scene_dot(x,y,zz,shade_col(col,shade))
   end do
  end do
 end subroutine
 subroutine scene_chain(a,b,r,col)
  real(c_double),intent(in)::a(3),b(3),r
  integer(c_int32_t),intent(in)::col
  integer::j,n
  real(c_double)::f
  n=max(2,int(sqrt(sum((a-b)**2))/r*1.4d0))
  do j=0,n
   f=real(j,c_double)/n;call scene_sphere(a*(1-f)+b*f,r,col)
  end do
 end subroutine
 ! Position at fraction f (0..1) of arc length along a polyline p(3,n).
 subroutine path_point(p,n,f,q,seg)
  integer,intent(in)::n
  real(c_double),intent(in)::p(3,n),f
  real(c_double),intent(out)::q(3)
  integer,intent(out)::seg
  real(c_double)::total,want,l,acc
  integer::i
  total=0
  do i=1,n-1
   total=total+sqrt(sum((p(:,i+1)-p(:,i))**2))
  end do
  want=max(0d0,min(1d0,f))*total;acc=0;q=p(:,n);seg=n-1
  do i=1,n-1
   l=sqrt(sum((p(:,i+1)-p(:,i))**2))
   if(acc+l>=want.and.l>0)then
    q=p(:,i)+(want-acc)/l*(p(:,i+1)-p(:,i));seg=i;return
   end if
   acc=acc+l
  end do
 end subroutine
 subroutine overlay_path(p,n,col,width,dashed)
  integer,intent(in)::n
  real(c_double),intent(in)::p(3,n),width
  integer(c_int32_t),intent(in)::col
  logical,intent(in)::dashed
  real(c_double)::x0,y0,z0,x1,y1,z1
  integer::i
  call scene_project(p(:,1),x0,y0,z0)
  do i=2,n
   call scene_project(p(:,i),x1,y1,z1)
   call aa_line(x0,y0,x1,y1,col,width,dashed,[real(vx,c_double),real(vy,c_double),real(vx+vw,c_double),real(vy+vh,c_double)])
   x0=x1;y0=y1
  end do
 end subroutine
 function view_key(extra1,extra2) result(k)
  real(c_double),intent(in)::extra1,extra2
  real(c_double)::k(14)
  k=[scene_yaw,scene_zoom_eff,real(vx,c_double),real(vy,c_double),real(vw,c_double),real(vh,c_double),real(fw,c_double),real(fh,c_double),real(render_scale,c_double),extra1,extra2,scene_pitch,scene_px,scene_py]
 end function
 subroutine cache_io(pix,dep,key,newkey,store,hit,ids)
  integer(c_int16_t),allocatable,target,intent(inout)::ids(:)
  integer(c_int32_t),allocatable,target,intent(inout)::pix(:)
  real(c_double),allocatable,target,intent(inout)::dep(:)
  real(c_double),intent(inout)::key(14)
  real(c_double),intent(in)::newkey(14)
  logical,intent(in)::store
  logical,intent(out)::hit
  type(c_ptr)::address
  integer::x0,x1,y0,y1,w,y,n,k,first
  x0=max(0,vx*render_scale);x1=min(fw,(vx+vw)*render_scale);y0=max(0,vy*render_scale);y1=min(fh,(vy+vh)*render_scale)
  w=x1-x0;n=w*(y1-y0);hit=.false.
  if(w<=0.or.n<=0)return
  if(store)then
   if(allocated(pix))then
    if(size(pix)/=n)deallocate(pix,dep)
   end if
   if(.not.allocated(pix))allocate(pix(n),dep(n))
   if(allocated(ids))then
    if(size(ids)/=n.or..not.story_collect)deallocate(ids)
   end if
   if(story_collect.and..not.allocated(ids))allocate(ids(n))
   do y=y0,y1-1
    k=(y-y0)*w+1;first=y*fw+x0+1
    if(story_collect)address=scene_copy_bytes(c_loc(ids(k)),c_loc(story_ids(first)),2_c_size_t*w)
    address=scene_copy_bytes(c_loc(pix(k)),c_loc(pixels(first)),4_c_size_t*w)
    address=scene_copy_bytes(c_loc(dep(k)),c_loc(depth(first)),8_c_size_t*w)
   end do
   key=newkey;hit=.true.
  else
   if(.not.allocated(pix))return
   if(story_collect.and..not.allocated(ids))return
   if(size(pix)/=n.or.any(abs(key-newkey)>1d-12))return
   do y=y0,y1-1
    k=(y-y0)*w+1;first=y*fw+x0+1
    if(story_collect)address=scene_copy_bytes(c_loc(story_ids(first)),c_loc(ids(k)),2_c_size_t*w)
    address=scene_copy_bytes(c_loc(pixels(first)),c_loc(pix(k)),4_c_size_t*w)
    address=scene_copy_bytes(c_loc(depth(first)),c_loc(dep(k)),8_c_size_t*w)
   end do
   hit=.true.
  end if
 end subroutine
 subroutine draw_anatomy()
  integer::i,k,j,seg
  real(c_double)::t(3,3),p(3),f,x,y,zz,pulse
  integer(c_int32_t)::col,artery,vein,node,tc
  logical::hit
  artery=rgba(226,74,86,255);vein=rgba(84,124,236,255);node=rgba(118,214,122,255);tc=rgba(80,232,224,255)
  call ensure_scene_depth()
  call cache_io(cache_pix1,cache_dep1,cache_key1,view_key(merge(1d0,0d0,show_skin),0d0),.false.,hit,atlas_ids)
  if(.not.hit)then
  call scene_clear_depth()
   story_part=21
  if(show_skin)then
   do i=1,mesh_n
    if(mesh_kind(i)/=1)cycle
    t=reshape(mesh(:,i),[3,3]);call scene_fill(t,rgba(96,70,110,255),0)
   end do
  end if
  ! Cutaway: internal systems are drawn over the skin silhouette with their own depth test.
  call scene_clear_depth()
  do i=1,sys_tri_n
   k=sys_tri_kind(i);t=reshape(sys_tri(:,i),[3,3])
   ! Correspond to the source atlas mesh groups in prepare_systems.py.
   select case(k)
   case(4);story_part=22
   case(6);story_part=30
   case(7);story_part=31
   case(8);story_part=32
   case default;story_part=0
   end select
   select case(k)
   case(4);col=rgba(200,70,84,255)
   case(6);col=rgba(118,112,222,255)
   case(7);col=rgba(156,96,178,255)
   case default;col=rgba(236,184,128,255)
   end select
   call scene_fill(t,col,0)
  end do
   story_part=23
  do i=1,mesh_n
   if(mesh_kind(i)==3)then
    t=reshape(mesh(:,i),[3,3]);call scene_fill(t,artery,0)
   end if
  end do
  do i=1,vessel_n
   story_part=merge(24,23,nint(vessel(8,i))==2)
   col=artery;if(nint(vessel(8,i))==2)col=vein
   call scene_segment(vessel(1:3,i),vessel(4:6,i),vessel(7,i),col)
  end do
   story_part=25
  do i=1,lnode_n
   call scene_sphere(lnode(1:3,i),min(.011d0,.004d0+lnode(4,i)*.15d0),node)
  end do
  ! Lungs last and screen-door transparent, so the heart and vessels behind them remain visible.
   story_part=26
  do i=1,mesh_n
   if(mesh_kind(i)==2)then
    t=reshape(mesh(:,i),[3,3]);call scene_fill(t,rgba(214,150,176,255),1)
   end if
  end do
  call cache_io(cache_pix1,cache_dep1,cache_key1,view_key(merge(1d0,0d0,show_skin),0d0),.true.,hit,atlas_ids)
  end if
  ! Illustrative tumour nodule (soft tissue of the left thigh); position is a teaching choice.
   story_part=27
  pulse=1+.06d0*sin(scene_time*2.2d0)
  do j=0,6
   p=tumour_site+.018d0*[cos(j*1.7d0),sin(j*2.3d0),cos(j*1.1d0)]*merge(0d0,1d0,j==0)
   call scene_sphere(p,.026d0*pulse,merge(rgba(255,150,78,255),rgba(214,120,196,255),mod(j,2)==0))
  end do
  call scene_project(tumour_site,tumour_sx,tumour_sy,zz);tumour_sr=.07d0*vh*scene_projection_gain*scene_zoom_eff
  ! Stage overlays (2-D, drawn on top): example blood route and schematic lymph drainage.
  if(story_stage==1)then
   call overlay_path(route,route_n,rgba(80,232,224,150),.9d0,.false.)
   call overlay_path(lymph,lymph_n,node,.9d0,.true.)
   call scene_clear_depth()
   story_part=28
   do j=0,7
    f=modulo(scene_time*.045d0+j/8d0,1d0);call path_point(route,route_n,f,p,seg)
    call scene_sphere(p,.016d0,tc)
    if(j==0)route_leg_now=route_leg(seg)
   end do
   story_part=29
   do j=0,3
    f=modulo(scene_time*.03d0+j/4d0,1d0);call path_point(lymph,lymph_n,f,p,seg)
    call scene_sphere(p,.011d0,node)
   end do
  else
   call overlay_path(lymph,lymph_n,rgba(118,214,122,110),.6d0,.true.)
  end if
  if(story_stage>=5)then
   ! Sample origins: tumour material for RNA; a blood draw is a different sample type.
   call scene_project(tumour_site,x,y,zz)
   call aa_line(x-9,y-9,x+9,y+9,rgba(255,235,120,255),1.6d0,.false.,[real(vx,c_double),real(vy,c_double),real(vx+vw,c_double),real(vy+vh,c_double)])
   call aa_line(x-9,y+9,x+9,y-9,rgba(255,235,120,255),1.6d0,.false.,[real(vx,c_double),real(vy,c_double),real(vx+vw,c_double),real(vy+vh,c_double)])
  end if
 end subroutine
 ! Axial skin section at the story thigh level. The illustrative target lies
 ! between local contour crossings x=.173107 and .207992 at this y and z.
 ! Interpolate edge crossings in atlas space before projecting the clipped faces.
 subroutine draw_biopsy_cutaway(progress,offset)
  real(c_double),intent(in)::progress
  real(c_double),intent(in),optional::offset
  real(c_double)::dz,entry,left
  integer::segments
  dz=0;if(present(offset))dz=offset
  call biopsy_section(dz,progress,.true.,segments,entry,left)
 end subroutine
 subroutine biopsy_section(dz,progress,draw,segments,entry,left)
  real(c_double),intent(in)::dz,progress
  logical,intent(in)::draw
  integer,intent(out)::segments
  real(c_double),intent(out)::entry,left
  real(c_double)::v(3,3),poly(3,4),edge(3,2),a(3),b(3),q(3),tri(3,3),ends(3,2)
  real(c_double)::cross_x,entry_x,den,frac,old_pitch,old_zoom
  integer::i,j,k,n,m,pass
  integer(c_int32_t)::surface,contour,gold
  surface=rgba(150,99,131,255);contour=rgba(90,240,229,255);gold=rgba(255,199,92,255)
  old_pitch=scene_pitch;old_zoom=scene_zoom_eff
  if(draw)then
   scene_pitch=.83d0;scene_zoom_eff=old_zoom*.93d0
  end if
  entry_x=huge(1d0);left=-huge(1d0);segments=0;entry=0
  do pass=merge(1,2,draw),2
   do i=1,mesh_n
    if(mesh_kind(i)/=1)cycle
    v=reshape(mesh(:,i),[3,3])
    do j=1,3
     v(:,j)=v(:,j)-[.19000d0,-.03744d0,tumour_site(3)+dz]
    end do
    if(maxval(v(1,:)) < -.19000d0 .or. minval(v(1,:))>.19d0)cycle
    if(minval(v(2,:))>.19d0.or.maxval(v(2,:))<-.19d0)cycle
    if(maxval(v(3,:))<-.17d0.or.minval(v(3,:))>0d0)cycle
    m=0;n=0
    do j=1,3
     k=mod(j,3)+1;a=v(:,j);b=v(:,k)
     if(a(3)<=0)then
      n=n+1;poly(:,n)=a
     end if
     if((a(3)>0).eqv.(b(3)>0))cycle
     q=a+(b-a)*(-a(3)/(b(3)-a(3)));q(3)=0
     n=n+1;poly(:,n)=q;m=m+1;edge(:,m)=q
    end do
    if(pass==1)then
     do j=2,n-1
      tri(:,1)=poly(:,1)*7;tri(:,2)=poly(:,j)*7;tri(:,3)=poly(:,j+1)*7
      call scene_fill(tri,surface,0)
     end do
    else if(m==2)then
     ends=edge*7
     segments=segments+1
     if(draw)call overlay_path(ends,2,contour,1.6d0,.false.)
     den=edge(2,2)-edge(2,1)
     if(abs(den)<1d-12)cycle
     frac=-edge(2,1)/den
     if(frac<0.or.frac>1)cycle
     cross_x=edge(1,1)+frac*(edge(1,2)-edge(1,1))
     if(cross_x>0)entry_x=min(entry_x,cross_x)
     if(cross_x<0)left=max(left,cross_x)
    end if
   end do
  end do
  a=0
  if(entry_x<1d0)entry=.19000d0+entry_x
  if(left> -1d0)left=.19000d0+left
  if(.not.draw)return
  if(entry_x<1d0)then
   ends=0;ends(1,1)=7*(entry_x+.045d0)
   ends(1,2)=ends(1,1)*(1-min(1d0,max(0d0,progress)*1.6d0))
   call overlay_path(ends,2,gold,2.4d0,.false.)
  end if
  call scene_sphere(a,.042d0,gold)
  scene_pitch=old_pitch;scene_zoom_eff=old_zoom
 end subroutine
 subroutine anchor_screen(i,x,y)
  integer,intent(in)::i
  real(c_double),intent(out)::x,y
  real(c_double)::zz
  call scene_project(anchor(:,i),x,y,zz)
 end subroutine
 ! Teaching material: the packed-cell mesh uses outward world-space normals.
 ! The directional key and hemispheric fill remain attached to the scene when
 ! the camera moves. Only atmospheric fade uses camera-relative depth z.
 ! Coefficients are dimensionless display choices; distances are in model units.
 pure function cell_light(n,z,col,transmission) result(rgb)
  real(real64),intent(in)::n(3),z
  integer(c_int32_t),intent(in)::col
  real(real64),intent(in),optional::transmission
  real(real64)::rgb(3),base(3),up,key,fade
  base=[real(ibits(col,0,8),real64),real(ibits(col,8,8),real64),real(ibits(col,16,8),real64)]
  up=.5_real64*(1+n(3))
  key=max(0._real64,dot_product(n,world_key))
  rgb=base*(ambient_floor+up*sky_fill+key_gain*key)
  if(present(transmission))rgb=rgb*transmission
  fade=haze_max*max(0._real64,min(1._real64,(z+.5_real64)/1.5_real64))
  rgb=min(255._real64,rgb*(1-fade)+fade*haze_rgb)
 end function
 ! A compact mesh-space proximity cue (not a mechanics or photon simulation).
 ! Use the closest sampled surface vertex belonging to another cell. The
 ! smoothstep reaches zero attenuation at 0.14 model units. Cells do not
 ! shadow themselves; this table is built only once and never uses the camera.
 subroutine prepare_cell_contacts(keys)
  integer,intent(in)::keys(4,normal_slots)
  integer::lo(3),hi(3),bin(3),i,j,x,y,z
  integer,allocatable::heads(:,:,:)
  integer,allocatable::next(:)
  real(real64)::gap2,delta(3),q,range2
  lo=huge(i);hi=-huge(i);contact_transmission=1;allocate(next(normal_slots));next=0
  do i=1,normal_slots
   if(keys(4,i)==0)cycle
   bin=floor(real(keys(1:3,i),real64)/contact_bin)
   lo=min(lo,bin);hi=max(hi,bin)
  end do
  allocate(heads(lo(1)-1:hi(1)+1,lo(2)-1:hi(2)+1,lo(3)-1:hi(3)+1))
  heads=0
  do i=1,normal_slots
   if(keys(4,i)==0)cycle
   bin=floor(real(keys(1:3,i),real64)/contact_bin)
   next(i)=heads(bin(1),bin(2),bin(3));heads(bin(1),bin(2),bin(3))=i
  end do
  range2=real(contact_bin,real64)**2
  do i=1,normal_slots
   if(keys(4,i)==0)cycle
   bin=floor(real(keys(1:3,i),real64)/contact_bin)
   gap2=range2
   do z=bin(3)-1,bin(3)+1
    do y=bin(2)-1,bin(2)+1
     do x=bin(1)-1,bin(1)+1
      j=heads(x,y,z)
      do while(j/=0)
       if(keys(4,j)/=keys(4,i))then
        delta=real(keys(1:3,i)-keys(1:3,j),real64)
        gap2=min(gap2,dot_product(delta,delta))
       end if
       j=next(j)
      end do
     end do
    end do
   end do
   q=1-sqrt(gap2/range2)
   contact_transmission(i)=1-contact_strength*q*q*(3-2*q)
  end do
  deallocate(heads,next)
 end subroutine
 ! Stable illustrative traits keyed to the bundled cell identity. Keep the
 ! target at its original size for co-registration with the molecular interface.
 pure real(real64) function packed_scale(id)
  integer,intent(in)::id
  packed_scale=1._real64+.003_real64*(mod(7*id+3,17)-8)
  if(id==cell_target)packed_scale=1
 end function
 pure function packed_position(p,id) result(q)
  real(real64),intent(in)::p(3)
  integer,intent(in)::id
  real(real64)::q(3)
  if(id==cell_target)then
   q=p
  else
   q=cell_centre(:,id)+packed_scale(id)*(p-cell_centre(:,id))
  end if
 end function
 function packed_colour(id,base) result(col)
  integer,intent(in)::id
  integer(c_int32_t),intent(in)::base
  integer(c_int32_t)::col
  integer::warm,bright
  warm=mod(5*id+1,13)-6
  bright=mod(3*id+2,9)-4
  col=rgba(ibits(base,0,8)+warm+bright,ibits(base,8,8)+bright,ibits(base,16,8)-warm+bright,255)
 end function
 subroutine prepare_cell_normals()
  integer,save::keys(4,normal_slots)
  integer::key(4),slot,face,j
  real(real64)::t(3,3),u(3),v(3),n(3)
  keys=0;cell_normal=0
  do face=1,cell_tri_n
   t=reshape(cell_tri(:,face),[3,3])
   do j=1,3
    packed_xyz(:,j,face)=packed_position(t(:,j),cell_tri_id(face))
   end do
   u=t(:,2)-t(:,1);v=t(:,3)-t(:,1)
   n=[u(2)*v(3)-u(3)*v(2),u(3)*v(1)-u(1)*v(3),u(1)*v(2)-u(2)*v(1)]
   if(dot_product(n,t(:,1)-cell_centre(:,cell_tri_id(face)))<0)n=-n
   do j=1,3
    ! Source coordinates have five decimal places. Compare all four keys after hashing.
    key=[nint(1.e5_real64*t(:,j)),cell_tri_id(face)]
    slot=1+modulo(dot_product(key,[31,127,503,17]),normal_slots)
    do while(keys(4,slot)/=0.and.any(keys(:,slot)/=key))
     slot=1+mod(slot,normal_slots)
    end do
    keys(:,slot)=key;corner_slot(j,face)=slot
    cell_normal(:,slot)=cell_normal(:,slot)+n
   end do
  end do
  do slot=1,normal_slots
   if(keys(4,slot)/=0)cell_normal(:,slot)=cell_normal(:,slot)/max(1.e-12_real64,norm2(cell_normal(:,slot)))
  end do
  ! Keep vertex ownership and normals from the source mesh. Query contact
  ! distances in the resized geometry, quantized at the same five decimals.
  do slot=1,normal_slots
   if(keys(4,slot)/=0)keys(1:3,slot)=nint(1.e5_real64*packed_position(real(keys(1:3,slot),real64)*1.e-5_real64,keys(4,slot)))
  end do
  call prepare_cell_contacts(keys)
 end subroutine
 real(real64) function packed_corner_transmission(face,corner) result(value)
  integer,intent(in)::face,corner
  value=contact_transmission(corner_slot(corner,face))
 end function
 subroutine draw_cell_surface(t,face,col,mode)
  real(real64),intent(in)::t(3,3)
  integer,intent(in)::face,mode
  integer(c_int32_t),intent(in)::col
  real(real64)::rgb(3,3),camera_depth_axis(3)
  integer::j,slot
  real(real64)::attenuation
  camera_depth_axis=[-sin(scene_yaw),cos(scene_yaw)*cos(scene_pitch),-cos(scene_yaw)*sin(scene_pitch)]
  do j=1,3
   slot=corner_slot(j,face)
   attenuation=1
   if(story_stage==3)attenuation=packed_corner_transmission(face,j)
   rgb(:,j)=cell_light(cell_normal(:,slot),dot_product(t(:,j),camera_depth_axis),col,attenuation)
  end do
  if(story_stage==3)then
   call scene_fill(t,col,mode,rgb,cell_tri_id(face))
  else
   call scene_fill(t,col,mode,rgb)
  end if
 end subroutine
 ! The static purple pass temporarily stores its owning cell ID in each
 ! opaque pixel's alpha byte. Resolve this tag before compositing other
 ! geometry. Only the nearer side of a boundary is shaded; identical IDs
 ! across two triangles are the interior of one surface. Depth is untouched.
 subroutine resolve_cell_rims(bounds)
  integer,intent(in)::bounds(4)
  integer::x,y,k,id,l,r,top,bottom,prev,up,adjx(4),adji(4),j
  integer,allocatable::above(:)
  integer(c_int32_t)::pixel
  logical::edge
  l=max(0,bounds(1));r=min(fw-1,bounds(2));top=max(0,bounds(3));bottom=min(fh-1,bounds(4))
  if(l>r.or.top>bottom)return
  allocate(above(l:r));above=255
  do y=top,bottom
   prev=255
   do x=l,r
    k=y*fw+x+1;pixel=pixels(k);id=ibits(pixel,24,8)
    up=above(x);above(x)=id
    if(id>=1.and.id<=cell_centre_n)then
     adjx=[prev,up,255,255];adji=[k-1,k-fw,k+1,k+fw]
     if(x<r)adjx(3)=ibits(pixels(k+1),24,8)
     if(y<bottom)adjx(4)=ibits(pixels(k+fw),24,8)
     edge=.false.
     do j=1,4
      if(adjx(j)==id)cycle
      if(adjx(j)==255)then
       edge=.true.;exit
      end if
      if(depth(k)<depth(adji(j)).or.(abs(depth(k)-depth(adji(j)))<=tiny(1._real64).and.id<adjx(j)))then
       edge=.true.;exit
      end if
     end do
     if(edge)then
      pixels(k)=rgba((7*ibits(pixel,0,8)+4)/8,(7*ibits(pixel,8,8)+4)/8,(7*ibits(pixel,16,8)+4)/8,255)
     else
      pixels(k)=ior(pixel,int(z'FF000000',c_int32_t))
     end if
    end if
    prev=id
   end do
  end do
  deallocate(above)
 end subroutine
 subroutine prepare_cells()
  integer::i,j
  real(c_double)::mx
  ! Place the packed cells on the right and turn the chosen target cell's face toward the T cell (-x).
  call prepare_cell_normals()
  mx=1d30
  do i=1,cell_tri_n
   if(cell_tri_id(i)/=cell_target)cycle
   do j=0,2
    mx=min(mx,cell_tri(1+3*j,i))
   end do
  end do
  cell_shift=[.55d0,-cell_centre(2,cell_target)*cell_scale,-cell_centre(3,cell_target)*cell_scale]
  cell_face=mx*cell_scale+cell_shift(1);cell_ready=.true.
 end subroutine
 function cp(p) result(q)
  real(c_double),intent(in)::p(3)
  real(c_double)::q(3)
  q=p*cell_scale+cell_shift
 end function
 subroutine add_anchor(p,s)
  real(c_double),intent(in)::p(3)
  character(len=*),intent(in)::s
  if(micro_n>=10)return
  micro_n=micro_n+1;micro_anchor(:,micro_n)=p;micro_name(micro_n)=s
 end subroutine
 ! A single C-alpha trace per deposited chain. The input coordinates share
 ! one rigid transform and radius. Never connect different chains or model gaps.
 subroutine draw_pmhc_backbone(centre,scale,show_peptide,colour_b)
  real(real64),intent(in)::centre(3),scale
  logical,intent(in)::show_peptide
  logical,optional,intent(in)::colour_b
  integer::g,i
  integer(c_int32_t)::col(3)
  real(real64)::a(3),b(3),radius
  col=[rgba(242,149,71,255),rgba(115,174,255,255),rgba(255,230,82,255)]
  do g=1,3
   if(g==3.and..not.show_peptide)cycle
   radius=scale*merge(.030_real64,.018_real64,g==3)
   do i=pmhc_first(g),pmhc_last(g)
    if(story_collect)story_part=merge(7,merge(8,6,g==2),g==1)
    if(measure_molecular_bounds)drawn_residue=i
    if(present(colour_b))col(g)=pmhc_colour(g,i,colour_b)
    a=centre+scale*pmhc_point(:,i)
    if(i>pmhc_first(g))then
     if(pmhc_residue(i)==pmhc_residue(max(1,i-1))+1)then
      b=centre+scale*pmhc_point(:,max(1,i-1))
      call scene_segment(b,a,radius,col(g))
     end if
    end if
    ! Peptide beads identify the nine observed residues. Exposed chain
    ! ends and isolated residues remain visible even beside a model gap.
    if(g==3.or.i==pmhc_first(g).or.i==pmhc_last(g))then
     call scene_sphere(a,radius*1.12_real64,col(g))
    else if(pmhc_residue(i)-pmhc_residue(max(1,i-1))/=1.or.pmhc_residue(min(pmhc_n,i+1))-pmhc_residue(i)/=1)then
     call scene_sphere(a,radius,col(g))
    end if
   end do
  end do
 end subroutine
 pure function pmhc_cross(u,v) result(w)
  real(real64),intent(in)::u(3),v(3)
  real(real64)::w(3)
  w=[u(2)*v(3)-u(3)*v(2),u(3)*v(1)-u(1)*v(3),u(1)*v(2)-u(2)*v(1)]
 end function
 subroutine prepare_pmhc_ribbon()
  integer::g,i,s,last,start,k,idx,j,kind
  real(real64)::p0(3),p1(3),p2(3),p3(3),a(3),b(3),t,dir(3),prior(3),normal(3),v(3),c,width,axis(3)
  logical::begins,arrow
  if(ribbon_count>0)return
  do g=1,3
   start=pmhc_first(g)
   do while(start<=pmhc_last(g))
    last=start
    do while(last<pmhc_last(g))
     if(pmhc_residue(last+1)/=pmhc_residue(last)+1)exit
     last=last+1
    end do
    do i=start,max(start,last-1)
     p1=pmhc_point(:,i);p2=pmhc_point(:,min(last,i+1))
     p0=pmhc_point(:,max(start,i-1));p3=pmhc_point(:,min(last,i+2))
     a=2*p0-5*p1+4*p2-p3;b=-p0+3*p1-3*p2+p3
     do s=0,ribbon_subdivisions
      if(i/=start.and.s==0)cycle
      if(start==last.and.s>0)exit
      t=real(s,real64)/ribbon_subdivisions
      k=ribbon_count+1;ribbon_count=k
      ribbon_path(:,k)=p1+.5d0*t*((p2-p0)+t*(a+t*b))
      dir=.5d0*((p2-p0)+t*(2*a+3*t*b))
      if(norm2(dir)<1d-12)dir=[1d0,0d0,0d0]
      dir=dir/norm2(dir)
      begins=i==start.and.s==0;ribbon_start(k)=begins
      if(begins)then
       j=minloc(abs(dir),dim=1);axis=0;axis(j)=1
       normal=pmhc_cross(dir,axis)
      else
       ! Shortest rotation between adjacent unit tangents, in Rodrigues form.
       v=pmhc_cross(prior,dir);c=dot_product(prior,dir)
       if(c>-.999999999d0)normal=normal+pmhc_cross(v,normal)+pmhc_cross(v,pmhc_cross(v,normal))/(1+c)
       normal=normal-dir*dot_product(dir,normal)
       if(norm2(normal)<1d-12)then
        axis=0;axis(minloc(abs(dir),dim=1))=1;normal=pmhc_cross(dir,axis)
       end if
      end if
      normal=normal/norm2(normal);prior=dir;ribbon_across(:,k)=normal
      idx=min(last,i+merge(1,0,t>=.5d0));ribbon_atom(k)=idx;ribbon_group(k)=g
      kind=pmhc_ss(idx);width=.008d0
      if(kind==1)width=.035d0
      if(kind==3)width=.022d0
      if(kind==2)width=.028d0
      arrow=.false.
      if(pmhc_ss(i)==2.and.i<last)arrow=pmhc_ss(min(last,i+1))/=2.or.i+1==last
      if(arrow)width=.047d0*(1-t)+.003d0*t
      if(g==3)width=.021d0
      ribbon_half(k)=width
     end do
    end do
    start=last+1
   end do
  end do
 end subroutine
 function pmhc_colour(g,i,colour_b) result(col)
  integer,intent(in)::g,i
  logical,intent(in)::colour_b
  integer(c_int32_t)::col
  real(real64)::f
  if(colour_b)then
   f=(pmhc_biso(i)-minval(pmhc_biso))/(maxval(pmhc_biso)-minval(pmhc_biso))
   col=rgba(nint(82+169*f),nint(176-33*f),nint(247-174*f),255)
  else
   select case(g)
   case(1);col=rgba(242,149,71,255)
   case(2);col=rgba(115,174,255,255)
   case default;col=rgba(255,230,82,255)
   end select
  end if
 end function
 subroutine draw_pmhc_ribbon(colour_b)
  logical,intent(in)::colour_b
  integer::k,i,g
  integer(c_int32_t)::col
  real(real64)::l(3),r(3),oldl(3),oldr(3),tri(3,3)
  oldl=0.d0;oldr=0.d0
  call prepare_pmhc_ribbon()
  do k=1,ribbon_count
   i=ribbon_atom(k);drawn_residue=i;g=ribbon_group(k);col=pmhc_colour(g,i,colour_b)
   l=ribbon_path(:,k)-ribbon_across(:,k)*ribbon_half(k)
   r=ribbon_path(:,k)+ribbon_across(:,k)*ribbon_half(k)
   if(k==1.or.ribbon_start(k))then
    call scene_sphere(ribbon_path(:,k),.012d0,col)
   else
    tri(:,1)=oldl;tri(:,2)=oldr;tri(:,3)=r;call scene_fill(tri,col,0)
    tri(:,2)=r;tri(:,3)=l;call scene_fill(tri,col,0)
   end if
   oldl=l;oldr=r
  end do
  do i=pmhc_first(3),pmhc_last(3)
   drawn_residue=i
   call scene_sphere(pmhc_point(:,i),.025d0,pmhc_colour(3,i,colour_b))
  end do
 end subroutine
 subroutine draw_pmhc_landmarks(pocket)
  integer,intent(in)::pocket
  integer::i
  if(pocket==1)then
   do i=1,size(pmhc_pocket_b)
    drawn_residue=pmhc_pocket_b(i)
    call scene_sphere(pmhc_point(:,pmhc_pocket_b(i)),.035d0,rgba(86,222,197,255))
   end do
   drawn_residue=pmhc_first(3)+1
    call scene_sphere(pmhc_point(:,pmhc_first(3)+1),.048d0,rgba(255,243,156,255))
  else if(pocket==2)then
   do i=1,size(pmhc_pocket_f)
    drawn_residue=pmhc_pocket_f(i)
    call scene_sphere(pmhc_point(:,pmhc_pocket_f(i)),.035d0,rgba(86,222,197,255))
   end do
   drawn_residue=pmhc_last(3)
    call scene_sphere(pmhc_point(:,pmhc_last(3)),.048d0,rgba(255,243,156,255))
  end if
 end subroutine
 subroutine draw_cell_scene()
  integer::i,j
  real(c_double)::t(3,3),p(3),q(3),f,xi,tcx,c(3),a,b,ms,xm,k,xs
  logical::hit
  integer(c_int32_t)::tcol,tum,other,hla,pep,b2m,tcr,cd3,cd8,lfa,icam
  tcol=rgba(65,205,205,255);tum=rgba(206,142,206,255);other=rgba(132,96,146,255)
  hla=rgba(255,172,82,255);pep=rgba(255,226,92,255);b2m=rgba(255,206,160,255)
  tcr=rgba(90,236,226,255);cd3=rgba(160,150,255,255);cd8=rgba(120,190,255,255);lfa=rgba(170,240,210,255);icam=rgba(232,170,236,255)
  if(recognition==3)hla=rgba(150,150,160,255)
  if(.not.cell_ready)call prepare_cells()
  micro_n=0;call ensure_scene_depth()
  xi=cell_face-.02d0
  ! Engineered T cell docks at the target face; closer in recognition stages.
  ms=2.4d0;tcx=xi-.17d0*ms-.48d0;if(story_stage==1)tcx=tcx-.25d0;if(story_stage==2)tcx=-1.4d0
  ! Packed neighbouring cells (generic geometry). Stage 2 shows an enlarged cutaway of the target cell only.
  call cache_io(cache_pix2,cache_dep2,cache_key2,view_key(real(merge(2,1,story_stage==2),c_double),merge(1d0,0d0,story_stage==3)),.false.,hit,cluster_ids)
  if(.not.hit)then
   call scene_clear_depth()
   rim_bounds=[fw,-1,fh,-1]
   do i=1,cell_tri_n
    if(story_stage==2.and.cell_tri_id(i)/=cell_target)cycle
    do j=1,3
     if(story_stage==3)then
      t(:,j)=cp(packed_xyz(:,j,i))
     else
      t(:,j)=cp(cell_tri(3*j-2:3*j,i))
     end if
     if(story_stage==2)t(:,j)=(cell_tri(3*j-2:3*j,i)-cell_centre(:,cell_target))*2.6d0+[.45d0,0d0,0d0]
    end do
    if(story_stage/=2)then
     p=(t(:,1)+t(:,2)+t(:,3))/3-cp(cell_centre(:,cell_tri_id(i)))
     if(-sin(scene_yaw)*p(1)+cos(scene_yaw)*p(2)>.25d0*sqrt(sum(p**2)))cycle
    end if
   story_part=merge(10,100+cell_tri_id(i),cell_tri_id(i)==cell_target)
    if(story_stage==3)then
     call draw_cell_surface(t,i,packed_colour(cell_tri_id(i),merge(tum,other,cell_tri_id(i)==cell_target)),0)
    else if(cell_tri_id(i)==cell_target)then
     call draw_cell_surface(t,i,tum,merge(1,0,story_stage==2))
    else
     call draw_cell_surface(t,i,other,0)
    end if
   end do
   if(story_stage==3)call resolve_cell_rims(rim_bounds)
   ! The stage-3 membrane is fixed relative to the cluster; the view key
   ! invalidates both cached colour and depth on rotation, pan or zoom.
   story_part=1
   if(story_stage==3)call scene_sphere_mode([tcx,0d0,0d0],.5d0,tcol,2)
   call cache_io(cache_pix2,cache_dep2,cache_key2,view_key(real(merge(2,1,story_stage==2),c_double),merge(1d0,0d0,story_stage==3)),.true.,hit,cluster_ids)
  end if
  micro_mid=cell_face
  c=cp(cell_centre(:,cell_target))
   story_part=1
  if(story_stage/=3)call scene_sphere([tcx,0d0,0d0],.5d0,tcol)
   story_part=2
  call scene_sphere([tcx-.08d0,.12d0,.02d0],.24d0,rgba(52,92,148,255))
  if(story_stage==2)then
   ! Antigen-processing route inside the enlarged target cell (illustrative order; not spatial truth or timing).
   k=2.6d0/.78d0;c=[.45d0,0d0,0d0];xs=c(1)-.85d0;micro_mid=c(1)-.2d0
   do i=1,cell_tri_n
    if(cell_tri_id(i)/=cell_target)cycle
    do j=0,2
     xs=min(xs,(cell_tri(1+3*j,i)-cell_centre(1,cell_target))*2.6d0+c(1))
    end do
   end do
   story_part=11
   call scene_sphere(c+k*[.10d0,.05d0,.08d0],.13d0*k,rgba(118,70,140,255))
   story_part=12
   q=c+k*[.0d0,-.04d0,.17d0];call scene_chain(c+k*[.06d0,-.05d0,.14d0],q,.010d0*k,hla)
   call scene_sphere(q,.028d0*k,rgba(240,240,240,255));call scene_sphere(q+k*[.028d0,0d0,-.022d0],.02d0*k,rgba(240,240,240,255))
   call scene_chain(q,c+k*[-.09d0,-.06d0,.07d0],.008d0*k,rgba(255,140,90,255))
   story_part=13
   p=c+k*[-.11d0,-.07d0,.0d0]
   do j=0,3
    do i=0,6
     a=i*.8976d0;call scene_sphere(p+k*[.02d0*sin(a),.02d0*cos(a),-.027d0+.018d0*j],.009d0*k,rgba(150,210,120,255))
    end do
   end do
   story_part=15
   do i=0,11
    a=-1.2d0+i*.2d0;call scene_sphere(c+k*[-.02d0+.13d0*cos(a)*.7d0,.0d0,-.15d0+.09d0*sin(a)],.014d0*k,rgba(110,170,220,255))
   end do
   story_part=14
   call scene_sphere(c+k*[-.155d0,-.01d0,-.075d0],.018d0*k,rgba(255,255,255,255));call scene_sphere(c+k*[-.14d0,-.01d0,-.10d0],.018d0*k,rgba(255,255,255,255))
   story_part=17
   do j=0,5
    f=modulo(scene_time*.12d0+j/6d0,1d0)
    if(f<.35d0)then
     p=(c+k*[-.09d0,-.06d0,.07d0])*(1-f/.35d0)+(c+k*[-.11d0,-.07d0,0d0])*(f/.35d0)
    else if(f<.6d0)then
     p=(c+k*[-.11d0,-.07d0,0d0])*(1-(f-.35d0)/.25d0)+(c+k*[-.15d0,-.01d0,-.09d0])*((f-.35d0)/.25d0)
    else
     p=(c+k*[-.15d0,-.01d0,-.09d0])*(1-(f-.6d0)/.4d0)+[xs,-.05d0,-.15d0]*((f-.6d0)/.4d0)
    end if
    call scene_sphere(p,.012d0*k,pep)
   end do
   story_part=16
   call scene_segment([xs+.06d0,-.05d0,-.15d0],[xs-.04d0,-.05d0,-.13d0],.035d0,hla)
   call scene_sphere([xs-.045d0,-.05d0,-.13d0],.025d0,pep)
   call add_anchor(c+k*[.10d0,.05d0,.20d0],'Nucleus: PRAME mRNA')
   call add_anchor(q,'Ribosome: translation')
   call add_anchor(c+k*[-.11d0,-.07d0,.03d0],'Proteasome: peptides')
   call add_anchor(c+k*[-.15d0,-.01d0,-.09d0],'TAP into ER')
   call add_anchor(c+k*[.06d0,0d0,-.19d0],'ER: peptide loads HLA-I')
   call add_anchor([xs-.04d0,-.05d0,-.13d0],'Surface peptide-HLA-I')
   return
  end if
  ! Membrane interface, molecules enlarged (ms) for legibility: tumour-side pHLA-I, T-cell-side TCR/CD3/CD8.
  xm=xi-.17d0*ms
  p=[xi,0d0,0d0]
  if(story_stage==3.and.recognition/=3)then
   ! The deposited complex is enlarged and placed on a teaching cell.
   ! The peptide-free scenario is an illustrative omission from the reference.
   q=p+[-.049d0*ms,-.023d0*ms,0d0]
   call draw_pmhc_backbone(q,.068d0*ms,recognition/=2)
  else
   story_part=7
  call scene_segment(p,p+[-.065d0*ms,0d0,.012d0*ms],.016d0*ms,hla)
   story_part=8
  call scene_sphere(p+[-.028d0*ms,0d0,-.03d0*ms],.017d0*ms,b2m)
   story_part=6
  if(recognition/=2)then
   do i=0,6
    call scene_sphere(p+[-.072d0*ms,0d0,(-.006d0+.006d0*i)*ms],.005d0*ms,pep)
   end do
  end if
  end if
  a=.03d0*ms;if(story_stage>=3.and.recognition==1)a=0
  if(story_stage>=3)then
   story_part=3
   q=[-.078d0*ms-a+xi,0d0,0d0]
   call scene_segment([xm,0d0,.026d0*ms],q+[0d0,0d0,.024d0*ms],.011d0*ms,tcr)
   call scene_segment([xm,0d0,.002d0*ms],q+[0d0,0d0,.0d0],.011d0*ms,tcr)
   story_part=4
   do i=0,2
    call scene_sphere([xm+.012d0*ms,.018d0*ms*cos(i*2.1d0),(-.03d0+.022d0*i)*ms],.009d0*ms,cd3)
   end do
   story_part=5
   call scene_segment([xm,0d0,-.06d0*ms],[xi-.03d0*ms-a,0d0,-.045d0*ms],.007d0*ms,cd8)
   story_part=9
   do i=0,7
    b=i*.785d0
    call scene_segment([xm,.11d0*ms*cos(b),.11d0*ms*sin(b)],[xi-.07d0*ms,.11d0*ms*cos(b),.11d0*ms*sin(b)],.006d0*ms,lfa)
    call scene_segment([xi-.07d0*ms,.11d0*ms*cos(b),.11d0*ms*sin(b)],[xi,.11d0*ms*cos(b),.11d0*ms*sin(b)],.006d0*ms,icam)
   end do
   call add_anchor([xm+.04d0*ms,0d0,.03d0*ms],'TCR alpha/beta (schematic)')
   call add_anchor([xm+.012d0*ms,0d0,-.03d0*ms],'CD3 complex (schematic)')
   call add_anchor([xm+.03d0*ms,0d0,-.055d0*ms],'CD8 co-receptor (schematic)')
   if(story_stage==3.and.recognition/=3)then
    q=p+[-.049d0*ms,-.023d0*ms,0d0]
    if(recognition/=2)call add_anchor(q+.068d0*ms*pmhc_point(:,344),'PRAME peptide (backbone)')
    if(recognition==2)call add_anchor(q+.068d0*ms*pmhc_point(:,344),'Peptide omitted (illustrative)')
    call add_anchor(q+.068d0*ms*pmhc_point(:,105),'HLA-A*02:01 (backbone)')
    call add_anchor(q+.068d0*ms*pmhc_point(:,295),'Beta-2 microglobulin (backbone)')
   else
   if(recognition/=2)call add_anchor(p+[-.072d0*ms,0d0,.03d0*ms],'PRAME peptide (schematic)')
   if(recognition==2)call add_anchor(p+[-.072d0*ms,0d0,.03d0*ms],'No peptide (illustrative)')
   call add_anchor(p+[-.04d0*ms,0d0,.008d0*ms],'HLA-I heavy chain (schematic)')
   call add_anchor(p+[-.028d0*ms,0d0,-.035d0*ms],'Beta-2 microglobulin (schematic)')
   end if
   call add_anchor([xi-.07d0*ms,0d0,.11d0*ms],'LFA-1/ICAM-1 ring (schematic)')
  end if
  if(story_stage==4.and.recognition==1)then
   story_part=18
   do i=1,14
    f=modulo(scene_time*.3d0+i/14d0,1d0)
    call scene_sphere([tcx+.1d0+(xm-tcx-.1d0)*f,-.52d0+.3d0*f,-.12d0+.24d0*modulo(i*.37d0,1d0)],.02d0,hla)
   end do
  end if
 end subroutine
 subroutine draw_rt_molecules(f)
  real(c_double),intent(in)::f
  integer::i
  real(c_double)::x
  call scene_clear_depth()
  do i=0,35
   x=-1.1d0+i*.063d0
   call scene_sphere([x,0d0,.1d0],.024d0,rgba(255,170,85,255))
   if(i<=int(f*35))call scene_sphere([x,-.03d0,-.04d0],.024d0,rgba(85,220,140,255))
  end do
  call scene_sphere([-1.1d0+2.2d0*f,-.12d0,-.08d0],.1d0,rgba(160,150,255,255))
 end subroutine
 subroutine draw_pcr_molecules(phase)
  real(c_double),intent(in)::phase
  integer::i
  real(c_double)::x,sep,f
  integer(c_int32_t)::a,b,c
  a=rgba(200,150,205,255);b=rgba(75,210,215,255);c=rgba(85,220,140,255)
  call scene_clear_depth();sep=.1d0
  if(phase<.34d0)sep=.1d0+.6d0*sin(phase/.34d0*1.5708d0)
  if(phase>=.34d0.and.phase<.67d0)sep=.7d0
  if(phase>=.67d0)sep=.7d0
  do i=0,35
   x=-1.1d0+i*.063d0
   call scene_sphere([x,0d0,sep],.024d0,a);call scene_sphere([x,0d0,-sep],.024d0,b)
   if(phase>=.34d0)then
    f=.16d0
    if(phase>=.67d0)f=.16d0+.84d0*(phase-.67d0)/.33d0
    if(i<36*f)call scene_sphere([x,-.03d0,sep-.1d0],.024d0,c)
    if(i>35-36*f)call scene_sphere([x,-.03d0,-sep+.1d0],.024d0,c)
   else if(sep<.35d0)then
    call scene_chain([x,0d0,sep],[x,0d0,-sep],.012d0,rgba(255,186,80,255))
   end if
  end do
  if(phase>=.85d0)then
   do i=1,5
    call scene_sphere([.05d0+i*.12d0,-.18d0,.15d0+i*.04d0],.03d0,rgba(255,235,85,255))
   end do
  end if
  if(phase>=.67d0)then
   f=min(1d0,(phase-.67d0)/.33d0)
   call scene_sphere([-1.1d0+2.2d0*f,-.12d0,sep-.14d0],.1d0,rgba(255,150,70,255))
   call scene_sphere([1.1d0-2.2d0*f,-.12d0,-sep+.14d0],.1d0,rgba(255,150,70,255))
  end if
 end subroutine
end module
