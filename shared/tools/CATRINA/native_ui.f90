module native_ui
 use iso_c_binding
 use iso_fortran_env, only: real64
 use native_model
 use profile_codec, only: profile_decimal
 use native_io
 use therapy_model
 use therapy_io
 use literature_demos
 use prame_scene
 use pmhc_9pkv, only: pmhc_caliper
 use catrina_references
 use native_molecule_view
 use pcr_md
 use research_qc
 use optical_qc
 use r2_framebuffer
 use r2_font
 implicit none
 integer(c_int),save::entry_feedback=0
 integer,save::export_count=0,export_page=0,export_mode=0,export_run=0,export_virtual=0
 real(c_double),save::export_xy(2,tm*tc)
 integer,save::export_reaction(tm*tc),export_ext(tm),export_rep(tm)
 character(len=64),save::export_sample(tm),export_target(tm)

 real(c_double),save::story_rt_remaining=0
 real(c_double),save::protocol_preview_ms=0
 logical,save::protocol_preview_play=.true.
 real(c_double),save::specimen_time=0
 real(c_double),save::specimen_yaw=0
 logical,save::specimen_play=.true.
 logical,save::specimen_detail=.true.
 type(therapy_run),save::well_demo
 real(c_double),save::well_elapsed=0,well_edges(0:4)=0,well_total=0
 integer,save::well_reads=-1
 logical,save::well_play=.true.
 real(c_double),save::well_point_x(tc,2)=0,well_point_y(tc,2)=0
 real(c_double),save::point_clock=0
 integer,save::comparison_run=-1
 integer,save::point_lane=0,point_cycle=0
 logical,save::point_play=.false.
 integer,parameter::track_capacity=180
 real(c_double),parameter::tumor_pos(3)=[1.10d0,0d0,0d0],tumor_radius=.59d0,tcell_radius=.17d0
 real(c_double),save::tcell_path(3,track_capacity)=0,tcell_clock=0
 integer,save::track_count=0,turn_log(track_capacity)=0
 logical,save::track_follow=.false.,track_play=.false.
 type(therapy_run),allocatable,save::product_assay
 real(c_double),save::product_clock=0,product_copies=0
 integer,save::product_reads=0
 logical,save::product_play=.false.
 integer,save::biopsy_slice=5,section_segments=0,core_id=0,core_slice=0,well_core=0,well_slice=0
 real(c_double),save::section_entry=0,section_left=0
 logical,save::biopsy_drag=.false.
 integer,parameter::pair_cycles=45
 real(real64),parameter::pair_amount(3)=[.25_real64,1._real64,4._real64]
 character(len=5),parameter::amount_text(3)=[character(len=5)::'0.25x','1x','4x']
 integer,save::pair_ids(2)=0,pair_slices(2)=0,pair_levels(2)=2,pair_selected(2)=0,pair_upper(2)=0,pair_reads=pair_cycles
 type(therapy_run),allocatable,save::pair_assay
 real(real64),save::pmhc_yaw=-.85d0,pmhc_pitch=.12d0,pmhc_zoom=.9d0
 logical,save::pmhc_drag=.false.,pmhc_ribbons=.true.,pmhc_measure=.false.,pmhc_by_b=.false.
 integer,save::pmhc_pocket=0
 logical,save::pmhc_orbit=.false.
 real(real64),save::pick_down(2)=0,focus_camera(3,3)=0
 character(len=1),parameter::pmhc_chain_name(3)=['A','B','P']

 real(real64),save::pair_ms=0
 logical,save::pair_play=.false.
 type(therapy_run),allocatable,save::noise_assay
 integer,save::noise_lane=1,noise_seed=42,noise_reads=45,noise_upper(2)=0
 real(real64),save::noise_ms=0,noise_mid=0
 logical,save::noise_on=.true.,noise_play=.false.,noise_edit=.false.
 character(len=4),save::noise_digits=''
 type(therapy_run),allocatable,save::fault_pair
 integer,save::investigation=1,invest_reads=45,invest_upper(2)=0,invest_back=100
 real(real64),save::invest_ms=0,invest_tau=.90_real64,invest_gain=1,invest_noise=0,invest_tube(2)=0
 logical,save::invest_play=.false.,invest_zoom=.false.
 integer,save::story_serial=0
 integer,save::lesson_serial(9)=0,lesson_reveal=0
 real(c_double),save::lesson_ms=0
 logical,save::lesson_play=.true.,lesson_return=.false.,lesson_molecule=.false.
 character(len=120),save::lesson_note=""
 integer,save::qc_tab=1,qc_gene=1,qc_flags_page=0,qc_sample_page=0,qc_text_page=0
 integer,save::width=1280,height=900,page=112,nb=0,buttons(7,200)=0,request=0,therapy_edit=0
 character(len=60)::blabel(200)=''
 logical,save::shell_navigation=.false.
 integer,save::nav_pages(512)=100,nav_count=0,nav_current=100,nav_chapter=1,nav_chapters(512)=1
 integer,save::focus_page=0,focus_id=0,focus_arg=0
 type(therapy_profile),save::matrix_view,workbench_draft(2)
 logical,save::draft_set(2)=.false.
 character(len=24)::edit_buffer=''
 character(len=len(edit_buffer))::recipe_initial_buffer='', workbench_initial_buffer=''
 integer::edit_catalog=0,edit_page=0
 logical::dirty=.true.
 ! r7: pointer position (logical coordinates) for the interactive curve read-out, the geometry of
 ! the last chart drawn, and the per-gene visibility filter used on the curves page.
 real(c_double),save::hover_x=-1,hover_y=-1,chart_cfg(10)=0
 logical,save::gene_show(7)=.true.
 integer,save::plate_page=1,recipe_rank=1,opt_page=0
 ! r7: curve series bookkeeping (which gene and which sample each plotted series belongs to),
 ! the all-samples switch and the Cq marker switch for the curves page.
 integer,save::series_n=0,series_gene(32)=0,series_si(32)=0
 ! r7: one-shot sound cue for the host (1 click, 2 run started, 3 run finished, 4 refused, 5 alert)
 integer,save::sound_cue=0,sound_seq=0
 ! r7: one continuous view instead of two panels. story_depth 0 = whole body, 1000 = synapse.
 logical,save::story_single=.true.
 integer,save::story_depth=0
 integer,save::depth_target=0
 integer,save::story_chapter=1
 ! r7: which chapter's narration the host should load (0 = none), and whether it should play
 integer,save::audio_chapter=0
 integer,save::audio_state=0,audio_pos=0
 logical,save::story_full=.false.,story_projection=.false.
 logical,save::play_all=.false.
 character(len=90),save::cap_note=''
 logical,save::over_plate=.false.
 logical,save::all_samples=.true.,show_cq=.true.
 ! r14: Fortran-only hit testing and tooltip state for all amplification plots.
 real(c_double),save::hit_dist(1024)=1d30,hit_value(1024)=0,hit_cq(1024)=0,hit_x(1024)=0,hit_y(1024)=0
 integer,save::hit_cycle(1024)=0,hit_sample(1024)=0,hit_gene(1024)=0,hit_role(1024)=0
 character(len=64),save::hit_name(1024)=''
 character(len=48),save::hit_target(1024)=''
 real(c_double),save::hit_box(4)=0
 integer,save::hover_count=0,hover_first=0
 ! r15: per-run sample/control visibility and per-view zoom/pan, entirely in Fortran.
 logical,save::sample_show(388,9)=.true.,graph_drag=.false.
 real(c_double),save::graph_zoomx(3)=1,graph_zoomy(3)=1,graph_panx(3)=0,graph_pany(3)=0
 real(c_double),save::graph_box(4)=0,graph_limits(4)=0,drag_x=0,drag_y=0
 integer,save::graph_context=1,graph_run=1,graph_seen(3)=0,legend_page=0,graph_visible=0,graph_total=0
 logical,save::scene_drag=.false.,scene_labels_on=.true.,viewer_drag=.false.
 real(c_double),save::scene_pan_x=0,scene_pan_y=0,scene_down_x=0,scene_down_y=0,viewer_down_x=0,viewer_down_y=0,viewer_drag_distance=0
 ! A chapter remembers its camera and timeline cursor without changing the shared well or cycle.
 logical,save::chapter_pose_saved(9)=.false.
 real(c_double),save::chapter_pose(7,9)=0d0
 integer,save::chapter_depth(2,9)=0
 integer,parameter::startup_count=25
 integer,save::startup_next=1,startup_failed=0,reference_cursor=1,reference_last=0,reference_stack(200)=1,reference_page=1
 real(c_double),save::logo_ms=0,intro_ms=0,startup_ms=0,startup_times(0:25)=0,wasm_heap_mb=-1,browser_heap_mb=-1,device_ram_gb=0
 integer,save::platform_mic=0,platform_sound=1,platform_voice=1,platform_pack=0
 character(c_char),target,save::reference_url_buffer(1024)=c_null_char
 integer,save::reference_url_length=0
 character(len=72),parameter::startup_names(25)=[character(len=72):: &
 'Framebuffer and LCARS palette','Embedded Noto glyph atlas','UTF-8 text and interface controls','PRAME research assay catalogue','Synthetic identifier mapping', &
 'Extraction and replicate layout','Integer-cycle acquisition buffers','Threshold Cq self-check','Control-role configuration','Technical replicate statistics', &
 'Editable reference-gene panel','Research QC policy definitions','Efficiency-fit work arrays','Native RDMLt package buffers','JSON profile validation', &
 'CRC-32 known-answer check','Public citation inventory','Embedded PDB coordinate sets','R2 molecule-viewer contact cache','PCR molecular state', &
 'BodyParts3D mesh arrays','Vascular and lymphatic geometry','Packed-cell geometry','Graph and animation interaction state','Local workspace hand-off']
 integer(c_int32_t),parameter::bg=int(z'FF10090D',c_int32_t),orange=int(z'FF649BFF',c_int32_t),purple=int(z'FFC99ACB',c_int32_t),ink=int(z'FFF3E0EA',c_int32_t),panel=int(z'FF281723',c_int32_t),cyan=int(z'FFDCDC60',c_int32_t)
contains
 function index_display(value) result(text)
  real(c_double),intent(in)::value
  character(len=40)::text
  if((abs(value)>0d0.and.abs(value)<0.000005d0).or.abs(value)>20000d0)then
   write(text,'(ES12.4E3)')value
   text=adjustl(text)
  else
   text=real_text(value,5)
  end if
 end function
 function grouped_readout(raw) result(out)
  ! Group a fixed-point readout in the English UI. Files keep their original representation.
  character(len=*),intent(in)::raw
  character(len=64)::out
  integer::i,j,first,last,n
  n=len_trim(raw);out=raw
  if(n==0.or.n>45)return
  first=1
  if(raw(1:1)=='-'.or.raw(1:1)=='+')first=2
  last=index(raw,'.')-1
  if(last<0)last=n
  if(last-first+1<5)return
  if(verify(raw(first:last),'0123456789')/=0)return
  out='';j=0
  do i=1,n
   if(i>first.and.i<=last.and.mod(last-i+1,3)==0)then
    j=j+1;out(j:j)=','
   end if
   j=j+1;out(j:j)=raw(i:i)
  end do
 end function
 subroutine label(s,x,y,color,scale)
  character(len=*),intent(in)::s
  integer,intent(in)::x,y,scale
  integer(c_int32_t),intent(in)::color
  integer::i,g,xx,yy,k,l,advance,level,copies,code,step
  advance=0;copies=scale*render_scale/2;i=1
  do while(i<=len_trim(s))
   call utf8_code(s,i,code,step);i=i+step
   g=glyph(code)
   do yy=0,font_height-1
    do xx=0,font_width-1
     level=int(iand(shiftr(glyph_rows((g-1)*font_height+yy+1),2*xx),3_c_int64_t))
     if(level==0)cycle
     do k=0,copies-1
      do l=0,copies-1
       call pixel_raw(x*render_scale+advance+xx*copies+k,y*render_scale+yy*copies+l,color,level/3d0)
      end do
     end do
    end do
   end do
   advance=advance+glyph_advance(g)*copies
  end do
 end subroutine
 subroutine utf8_code(s,i,code,step)
  ! Decodes one UTF-8 sequence at s(i:); malformed bytes are shown as single characters.
  character(len=*),intent(in)::s
  integer,intent(in)::i
  integer,intent(out)::code,step
  integer::b,n
  n=len_trim(s);b=iachar(s(i:i));code=b;step=1
  if(b>=240.and.i+3<=n)then
   code=iand(b,7)*262144+iand(iachar(s(i+1:i+1)),63)*4096+iand(iachar(s(i+2:i+2)),63)*64+iand(iachar(s(i+3:i+3)),63);step=4
  else if(b>=224.and.i+2<=n)then
   code=iand(b,15)*4096+iand(iachar(s(i+1:i+1)),63)*64+iand(iachar(s(i+2:i+2)),63);step=3
  else if(b>=192.and.i+1<=n)then
   code=iand(b,31)*64+iand(iachar(s(i+1:i+1)),63);step=2
  end if
 end subroutine
 subroutine soft_panel(x,y,w,h,r,c)
  integer,intent(in)::x,y,w,h,r
  integer(c_int32_t),intent(in)::c
  integer::i,pad
  real(c_double)::dy
  do i=0,h-1
   pad=0
   if(i<r.or.i>=h-r)then
    dy=real(r,c_double)-.5d0-min(i,h-i-1)
    pad=ceiling(r-sqrt(max(0d0,r*r-dy*dy)))
   end if
   call rectangle(x+pad,y+i,max(0,w-2*pad),1,c)
  end do
 end subroutine
 subroutine workbench_rail(ready)
  logical,intent(in)::ready
  integer::u
  u=(width-150)/3
  call rail_key(1004,'Load experiment / JSON profile','INPUT','Load experiment / JSON',60,u-8,orange,ready)
  call rail_key(1404,'References','LIBRARY','References',60+u,u-8,purple,.true.)
  call rail_key(1403,'Voice / sound help','AUDIO','Voice / sound help',60+2*u,width-150-2*u,cyan,.true.)
 end subroutine
 subroutine rail_key(id,name,group,title,x,w,accent,enabled)
  integer,intent(in)::id,x,w
  character(len=*),intent(in)::name,group,title
  integer(c_int32_t),intent(in)::accent
  logical,intent(in)::enabled
  integer(c_int32_t)::tone
  tone=accent
  if(.not.enabled)tone=purple
  call button(id,0,'',x,700,w,78,enabled)
  blabel(nb)=name
  call soft_panel(x,700,w,78,16,tone)
  call rectangle(x+16,700,w-16,78,tone)
  call rectangle(x+14,706,w-14,72,panel)
  call label(group,x+28,715,tone,1)
  call label(title,x+28,744,ink,1)
 end subroutine
 subroutine home_card(id,title,detail,number,x,y,w,enabled,accent)
  integer,intent(in)::id,number,x,y,w
  character(len=*),intent(in)::title,detail
  logical,intent(in)::enabled
  integer(c_int32_t),intent(in)::accent
  integer(c_int32_t)::edge
  edge=accent;if(.not.enabled)edge=purple
  call button(id,0,'',x,y,w,110,enabled);blabel(nb)=title
  call soft_panel(x,y,w,110,20,edge)
  call soft_panel(x+2,y+10,w-4,98,18,panel)
  call label('0'//trim(integer_text(number)),x+18,y+25,edge,2)
  call label(title,x+75,y+25,ink,2)
  call label(detail,x+20,y+76,purple,1)
 end subroutine
 subroutine button(id,arg,s,x,y,w,h,enabled,text_size)
  integer,intent(in)::id,arg,x,y,w,h
  logical,intent(in)::enabled
  character(len=*),intent(in)::s
  integer(c_int32_t)::c
  integer,optional,intent(in)::text_size
  integer::size_used
  if(page==107.and.story_projection)return
  if(shell_navigation.and.(id==1.or.index(s,'Back to ')==1.or.trim(s)=='Back'.or.trim(s)=='Home'))return
  if(nb>=size(buttons,2))return
  nb=nb+1;buttons(:,nb)=[id,arg,x,y,w,h,0];if(enabled)buttons(7,nb)=1;blabel(nb)=s
  c=panel;if(enabled)c=purple
  if((id==2.or.id==53).and.enabled)c=orange
  call soft_panel(x,y,w,h,min(20,h/2),c)
  size_used=1
  if(present(text_size))size_used=fit_label(s,text_size,w-24)
  if(enabled)then
   call label(s,x+12,y+max(0,(h-18*size_used)/2),bg,size_used)
  else
   call label(s,x+12,y+max(0,(h-18*size_used)/2),ink,size_used)
  end if
 end subroutine
 integer function fit_label(s,requested,available) result(scale)
  character(len=*),intent(in)::s
  integer,intent(in)::requested,available
  integer::i,code,step,advance
  advance=0;i=1
  do while(i<=len_trim(s))
   call utf8_code(s,i,code,step)
   advance=advance+glyph_advance(glyph(code));i=i+step
  end do
  scale=max(1,min(requested,2*available/max(advance,1)))
 end function
 subroutine codes(s,a,n)
  character(len=*),intent(in)::s
  integer(c_int),intent(out)::a(*)
  integer,intent(out)::n
  integer::i
  n=len_trim(s)
  do i=1,n
   a(i)=iachar(s(i:i))
  end do
 end subroutine
 subroutine more_codes(s,a,n)
  character(len=*),intent(in)::s
  integer(c_int),intent(inout)::a(*)
  integer,intent(inout)::n
  integer::i
  do i=1,len_trim(s)
   n=n+1;a(n)=iachar(s(i:i))
  end do
 end subroutine

 function native_render() result(ptr) bind(c)
  type(c_ptr)::ptr
  if(shell_navigation.and.page/=112.and.page/=113)then
   if(page/=nav_current.or.(page==107.and.story_chapter/=nav_chapter))then
    if(nav_count==size(nav_pages))then
     nav_pages(1:511)=nav_pages(2:512)
     nav_chapters(1:511)=nav_chapters(2:512)
     nav_count=nav_count-1
    end if
    nav_count=nav_count+1
    nav_pages(nav_count)=nav_current
    nav_chapters(nav_count)=nav_chapter
    nav_current=page
    nav_chapter=story_chapter
   end if
  end if
  story_frame_valid=.false.;story_collect=.false.
  export_count=0;export_page=0
  nb=0;hover_count=0;hover_first=0;render_scale=2
  if(page==107.or.page==111.or.page==112.or.page==113.or.page==120.or.page==121.or.page==122.or.page==123.or.page==124.or.page==125.or.page==126.or.page==127.or.page==128.or.page==129)render_scale=2*max(1,ceiling(1920d0/width))
  if(page==103.and.active)then
   call draw_therapy_chart(tr)
  else if(page==103.and.chosen>0)then
   call draw_therapy_chart(hist(chosen))
  else
   call allocate_frame(width,height,bg)
  end if
  if(page==107)then
   ! allocate_frame already cleared this full-screen chapter. Draw each layer once.
   call draw_story_page()
   call draw_header()
  else if(page==129)then
   call draw_pmhc_focus()
   call draw_header()
  else if(page==112)then
   call draw_intro()
  else if(page==113)then
   call draw_startup();call draw_loading_memory()
  else
   call rectangle(0,155,30,130,purple);call rectangle(0,295,30,110,rgba(155,145,255,255));call rectangle(0,415,30,100,orange);call rectangle(0,525,30,max(0,height-610),purple)
   call draw_header()
   call draw_therapy_page()
   if(page==111)call draw_header()
   if(lesson_return.and.page/=107)call button(1156,0,'Back to lesson',width-390,78,170,24,.true.)
  end if
  call draw_keyboard_focus()
  ptr=c_loc(pixels(1));dirty=.false.
 end function
 integer function focused_control() result(idx)
  integer::i
  idx=0
  if(page/=focus_page.or.focus_id==0)return
  do i=1,nb
   if(buttons(7,i)/=0.and.buttons(1,i)==focus_id.and.buttons(2,i)==focus_arg)then
    idx=i;return
   end if
  end do
 end function
 subroutine draw_keyboard_focus()
  integer::idx,x,y,w,h
  idx=focused_control()
  if(idx==0)then
   focus_id=0;return
  end if
  x=buttons(3,idx);y=buttons(4,idx);w=buttons(5,idx);h=buttons(6,idx)
  call rectangle(x,y,w,3,bg);call rectangle(x,y+h-3,w,3,bg)
  call rectangle(x,y,3,h,bg);call rectangle(x+w-3,y,3,h,bg)
  call rectangle(x+3,y+3,w-6,3,ink);call rectangle(x+3,y+h-6,w-6,3,ink)
  call rectangle(x+3,y+3,3,h-6,ink);call rectangle(x+w-6,y+3,3,h-6,ink)
 end subroutine
 integer function keyboard_control(action) result(idx)
  integer,intent(in)::action
  integer::i,step_
  type(c_ptr)::frame
  idx=0
  if(action==0)then
   if(focus_id/=0)dirty=.true.
   focus_id=0;return
  end if
  if(dirty)frame=native_render()
  idx=focused_control()
  select case(action)
  case(2)
   if(idx==0)return
   if(focus_id==1)then
    page=100;therapy_edit=0;audio_chapter=0;play_all=.false.;request=10;lesson_return=.false.
   else
    i=focus_id;step_=focus_arg
    call therapy_action(i,step_)
   end if
   if(page/=focus_page.or.therapy_edit>0.or.noise_edit)focus_id=0
   dirty=.true.
  case(-1,1)
   i=idx;step_=action
   if(idx==0.and.step_<0)i=nb+1
   do
    i=i+step_
    if(i<1.or.i>nb)exit
    if(buttons(7,i)==0)cycle
    focus_page=page;focus_id=buttons(1,i);focus_arg=buttons(2,i)
    idx=i;dirty=.true.;return
   end do
   focus_id=0;dirty=.true.;idx=0
  end select
 end function
 subroutine native_event(kind,x,y,value) bind(c)
  integer(c_int),value::kind,value
  real(c_double),value::x,y
  integer::i
  logical::handled
  real(c_double)::gx,gy
  type(c_ptr)::ptr
  gx=x/render_scale;gy=y/render_scale
  select case(kind)
  case(1)
   focus_id=0
   handled=.false.
   if(dirty)ptr=native_render()
   gx=x/render_scale;gy=y/render_scale
   do i=nb,1,-1
    if(buttons(7,i)==0)cycle
    if(x/render_scale>=buttons(3,i).and.x/render_scale<=buttons(3,i)+buttons(5,i).and.y/render_scale>=buttons(4,i).and.y/render_scale<=buttons(4,i)+buttons(6,i))then
     handled=.true.
     if(buttons(1,i)==1)then
      page=100;therapy_edit=0;audio_chapter=0;play_all=.false.;request=10;lesson_return=.false.
     else
      call therapy_action(buttons(1,i),buttons(2,i))
     end if
     exit
    end if
   end do
   if(.not.handled.and.page==126)call pick_pair_read(gx,gy,max(13d0,real(value,real64)/render_scale))
   if(.not.handled.and.page==125)then
    biopsy_drag=abs(gy-360d0)<=20.and.gx>=slider_left()-10.and.gx<=width-68
    if(biopsy_drag)call move_slice(gx)
   end if
   if(.not.handled.and.page==121)call pick_well_point(gx,gy,max(12d0,real(value,real64)/render_scale))
   if(.not.handled.and.page==129.and.gx>=330.and.gx<width-50.and.gy>=215.and.gy<height-150)then
    pmhc_drag=.true.;pmhc_orbit=.false.;pick_down=[gx,gy];scene_down_x=gx;scene_down_y=gy
   else if(.not.handled.and.page==111)then
    viewer_drag=.true.;viewer_down_x=gx;viewer_down_y=gy;viewer_drag_distance=0
   else if(.not.handled.and.scene_on_page().and.gx>330.and.gy>180.and.gy<height-270)then
    scene_drag=.true.;scene_down_x=gx;scene_down_y=gy
   end if
   if(.not.handled.and.graph_on_page().and.graph_contains(gx,gy))then
    graph_drag=.true.;drag_x=gx;drag_y=gy
   end if
  case(3)
   if(pmhc_drag.and.page==129.and..not.pmhc_orbit)then
    if(sum(([gx,gy]-pick_down)**2)<=25._real64.and.gx>=330.and.gx<width-50.and.gy>=215.and.gy<height-150)then
     if(exam_mode>=1.and.exam_mode<=3)then
      call exam_hit(int(x),int(y),pmhc_measure)
     else if(exam_mode==0)then
      call select_focus_part(pick_molecular_pixel(int(x),int(y)))
     end if
    end if
   end if
   pmhc_drag=.false.
   biopsy_drag=.false.
   if(viewer_drag.and.viewer_drag_distance<5d0)call mv_pick(gx,gy)
   graph_drag=.false.;scene_drag=.false.;viewer_drag=.false.
  case(6)
   if(page==129.and.value/=0)then
    call therapy_action(1603,merge(1,-1,value<0))
   else if(page==111)then
    if(value<0)mv_dist=max(15d0,mv_dist/1.15d0)
    if(value>0)mv_dist=min(800d0,mv_dist*1.15d0)
   else if(scene_on_page().and.gx>330.and.gy>180.and.gy<height-270)then
    if(value<0)scene_zoom=min(4d0,scene_zoom*1.15d0)
    if(value>0)scene_zoom=max(.3d0,scene_zoom/1.15d0)
   end if
   if(graph_on_page().and.graph_contains(gx,gy))call graph_scale(merge(1,-1,value<0),gx,gy)
  case(4)
   if(page==129)then
    if(value==27)call therapy_action(1601,0)
    if(value==37.or.value==39)call therapy_action(1602,merge(1,-1,value==39))
    dirty=.true.;return
   end if
   if(page==128.and.value==27)then
    page=invest_back;invest_play=.false.;dirty=.true.;return
   end if
   if(page==127.and.noise_edit)then
    call noise_seed_key(value);dirty=.true.;return
   end if
   if(page==127.and.value==27)then
    page=126;noise_play=.false.;dirty=.true.;return
   end if
   if(page==126.and.value==27)then
    page=125;pair_play=.false.;dirty=.true.;return
   end if
   if(page==125)then
    if(value==37)call select_slice(biopsy_slice-1)
    if(value==39)call select_slice(biopsy_slice+1)
    if(value==27)page=120
    dirty=.true.;return
   end if
   if(page==112)then
    if(value==27)page=113
    dirty=.true.;return
   end if
   if(page==113)then
    if(value==13.and.startup_next>startup_count.and.startup_failed==0)page=100
    dirty=.true.;return
   end if
   if(page==113.and.value==13.and.startup_next>startup_count.and.startup_failed==0)page=100
   if(therapy_edit>0)then
    call therapy_key(value,int(x))
   else
    if(value==27)then
     page=100;audio_chapter=0;play_all=.false.;request=10;lesson_return=.false.
    end if
    if(value==32)then
    story_rt_remaining=0;call therapy_stop()
   end if
   end if
  case(2)
   if(biopsy_drag.and.page==125)call move_slice(gx)
   if(pmhc_drag.and.page==129)then
    if(sum(([gx,gy]-pick_down)**2)>25._real64)pmhc_orbit=.true.
    if(pmhc_orbit)then
     pmhc_yaw=pmhc_yaw+(gx-scene_down_x)*.008d0
     pmhc_pitch=max(-1.5d0,min(1.5d0,pmhc_pitch+(gy-scene_down_y)*.008d0))
     scene_down_x=gx;scene_down_y=gy;focus_hover=0
    end if
   else if(page==129)then
    i=pick_molecular_pixel(int(x),int(y))
    if(i==focus_hover)return
    focus_hover=i
   else if(viewer_drag.and.page==111)then
    mv_yaw=mv_yaw+(gx-viewer_down_x)*.008d0;mv_pitch=max(-1.5d0,min(1.5d0,mv_pitch+(gy-viewer_down_y)*.008d0))
    viewer_drag_distance=viewer_drag_distance+abs(gx-viewer_down_x)+abs(gy-viewer_down_y)
    viewer_down_x=gx;viewer_down_y=gy;mv_spin=.false.
   else if(scene_drag.and.scene_on_page())then
    scene_yaw=scene_yaw+(gx-scene_down_x)*.008d0;scene_pitch=max(-1.4d0,min(1.4d0,scene_pitch+(gy-scene_down_y)*.008d0))
    scene_down_x=gx;scene_down_y=gy
   end if
   if(graph_drag.and.graph_on_page())then
    graph_panx(graph_context)=graph_panx(graph_context)-(gx-drag_x)/max(1d0,graph_box(3)-graph_box(1))/graph_zoomx(graph_context)
    graph_pany(graph_context)=graph_pany(graph_context)+(gy-drag_y)/max(1d0,graph_box(4)-graph_box(2))/graph_zoomy(graph_context)
    call graph_clamp();drag_x=gx;drag_y=gy
   end if
   if(page==103.or.page==107.or.(page==108.and.qc_tab==2))then
    hover_x=x/render_scale;hover_y=y/render_scale
   else
    hover_x=-1;hover_y=-1
   end if
  case(7)
   pmhc_drag=.false.;focus_hover=0
   biopsy_drag=.false.
   hover_x=-1;hover_y=-1;hover_count=0;hover_first=0;graph_drag=.false.;scene_drag=.false.;viewer_drag=.false.
  case(5)
   focus_hover=0;pmhc_drag=.false.
   ! r7: follow the browser window so the application fills the screen; the layouts below reflow
   width=max(1100,min(3840,int(x)));height=max(800,min(2160,int(y)))
  end select
  dirty=.true.
 end subroutine
 integer(c_int) function native_tick(ms) result(changed) bind(c)
  real(c_double),value::ms
  logical::was
  if(page==112.or.page==113)then
   logo_ms=logo_ms+max(0d0,min(ms,250d0))
   startup_ms=startup_ms+max(0d0,ms)
   if(startup_next<=startup_count)then
    if(.not.allocated(pixels))call allocate_frame(width,height,bg)
    call startup_step(startup_next)
    startup_times(startup_next)=startup_ms
    startup_next=startup_next+1
   end if
   if(page==112)then
    intro_ms=intro_ms+max(0d0,ms)
    if(.not.ready)call md_reset(2)
    call md_advance(max(0d0,min(ms,250d0))/1000)
    if(startup_failed/=0)then
     page=113
    else if(startup_next>startup_count.and.intro_ms>=1800d0)then
     page=100
    end if
   end if
   dirty=.true.;changed=1;return
  end if
  if(page==117.and.protocol_preview_play)then
   protocol_preview_ms=modulo(protocol_preview_ms+max(0d0,min(ms,250d0)),12000d0)
   dirty=.true.
  end if
  if(page==120)then
   if(specimen_play)then
    specimen_time=min(9d0,specimen_time+max(0d0,min(ms,250d0))/1000d0)
    if(specimen_time>=9d0)specimen_play=.false.
    dirty=.true.
   end if
   changed=merge(1,0,dirty);return
  end if
  if(page==128)then
   if(invest_play)then
    invest_ms=invest_ms+max(0d0,min(ms,250d0))
    if(invest_ms>=160d0)then
     invest_ms=invest_ms-160d0;invest_reads=min(pair_cycles,invest_reads+1)
     call investigation_acquire()
     if(invest_reads==pair_cycles)invest_play=.false.
     dirty=.true.
    end if
   end if
   changed=merge(1,0,dirty);return
  end if
  if(page==127)then
   if(noise_play)then
    noise_ms=noise_ms+max(0d0,min(ms,250d0))
    if(noise_ms>=160d0)then
     noise_reads=min(pair_cycles,noise_reads+1);noise_ms=noise_ms-160d0;call noise_acquire()
     if(noise_reads==pair_cycles)noise_play=.false.
     dirty=.true.
    end if
   end if
   changed=merge(1,0,dirty);return
  end if
  if(page==126)then
   if(pair_play)then
    pair_ms=pair_ms+max(0d0,min(ms,250d0))
    if(pair_ms>=160d0)then
     pair_reads=min(pair_cycles,pair_reads+1);pair_ms=pair_ms-160d0
     call pair_acquire()
     if(pair_reads>=pair_cycles)pair_play=.false.
     dirty=.true.
    end if
   end if
   changed=merge(1,0,dirty);return
  end if
  if(page==125)then
   changed=merge(1,0,dirty);return
  end if
  if(page==124)then
   if(product_play)then
    product_clock=min(5d0,product_clock+max(0d0,min(ms,250d0))/4800d0)
    if(product_clock>=5)product_play=.false.
    dirty=.true.
   end if
   changed=merge(1,0,dirty);return
  end if
  if(page==123)then
   if(track_play)then
    tcell_clock=min(1d0,tcell_clock+max(0d0,min(ms,250d0))/14000d0)
    if(tcell_clock>=1d0)track_play=.false.
    dirty=.true.
   end if
   changed=merge(1,0,dirty);return
  end if
  if(page==122)then
   if(point_play)then
    point_clock=min(point_end(),point_clock+point_end()*max(0d0,min(ms,250d0))/8000d0)
    if(point_clock>=point_end())point_play=.false.
    dirty=.true.
   end if
   changed=merge(1,0,dirty);return
  end if
  if(page==121)then
   if(well_play)then
    well_elapsed=min(well_total,well_elapsed+well_edges(4)*max(0d0,min(ms,250d0))/3000d0)
    if(well_elapsed>=well_total)well_play=.false.
    dirty=.true.
   end if
   changed=merge(1,0,dirty);return
  end if
  was=active
  if(int(logo_ms/125d0)/=int((logo_ms+max(0d0,min(ms,250d0)))/125d0))dirty=.true.
  logo_ms=logo_ms+max(0d0,min(ms,250d0))
  if(page==111.and.mv_spin)then
   call mv_tick(min(200d0,max(0d0,ms))/1000);dirty=.true.
  end if
  ! the story eases towards each chapter's viewpoint rather than jumping to it
  if(page==107.and.story_depth/=depth_target)then
   if(story_depth<depth_target)story_depth=min(depth_target,story_depth+max(1,nint(ms*0.35d0)))
   if(story_depth>depth_target)story_depth=max(depth_target,story_depth-max(1,nint(ms*0.6d0)))
   dirty=.true.
  end if
  if(page/=107.or.(scene_play.and.lesson_play))call therapy_tick(ms)
  if(page==107.and.story_chapter>=4.and.story_chapter<=8.and.story_serial>0)then
   if(active.and.tr%serial==story_serial)then
    call calculate_cq(tr);lesson_reveal=tr%ncy
   else if(story_serial<=hn)then
    lesson_serial(story_chapter)=story_serial;lesson_reveal=hist(story_serial)%ncy
   end if
  end if
  if(active)call calculate_cq(tr)
  if(was.and..not.active)call cue(3)
  if(was.and.(page/=107.or.scene_play))dirty=.true.
  if(page/=107)story_rt_remaining=0
  if(story_rt_remaining>0.and.scene_play)then
   story_rt_remaining=max(0d0,story_rt_remaining-ms)
   if(story_rt_remaining<=0)then
    if(md_mode==1)then
     rt_progress=1;call extend(0d0)
    end if
    if(.not.active)then
     call start_therapy()
     if(active)then
      story_serial=tr%serial
      tr%source='PRAME educational virtual RNA-abundance demo; assumed target Cq; no trafficking or response prediction'
     end if
    end if
   end if
   dirty=.true.
  end if
  if(page==107.and.scene_play)then
   scene_time=scene_time+min(ms,200d0)/1000d0;dirty=.true.
   if(story_stage==5)then
    ! Coarse-grained molecular view: RT mode during the RT prelude, then the illustrated PCR loop.
    if(story_rt_remaining>0)then
     if(md_mode/=1.or.rt_progress>1-story_rt_remaining/5000d0+.05d0)call md_reset(1)
     rt_progress=1-story_rt_remaining/5000d0
    else if(md_mode/=2)then
     call md_reset(2)
    end if
    call md_advance(min(ms,250d0)/1000d0)
   end if
  end if
  changed=0;if(dirty)changed=1
 end function
 ! r7: the chapter whose narration the host should load and play
 ! r7: the host reports what the narration is doing, so the page can say so and advance itself
 subroutine native_set_audio(state,pos) bind(c)
  integer(c_int),value::state,pos
  audio_state=state;audio_pos=pos;dirty=.true.
  ! only a deliberate 'play all' walks on to the next chapter by itself
  if(state==4.and.play_all.and.story_full.and.story_chapter<9)call apply_chapter(story_chapter+1)
 end subroutine
 integer(c_int) function native_audio_chapter()result(v) bind(c)
  v=audio_chapter
 end function
 integer(c_int) function native_generate_notice() result(v) bind(c)
  v=merge(1_c_int,0_c_int,capacity_notice)
  capacity_notice=.false.
 end function
 integer(c_int) function native_request()result(v) bind(c)
  v=request;request=0
 end function
 function native_output()result(p) bind(c)
  type(c_ptr)::p
  call ensure_output(1);p=c_loc(output(1))
 end function
 integer(c_int) function native_output_size()result(n) bind(c)
  n=output_size
 end function
 function native_filename()result(p) bind(c)
  type(c_ptr)::p
  p=c_loc(output_name(1))
 end function
 integer(c_int) function native_filename_size()result(n) bind(c)
  n=name_size
 end function
 integer(c_int) function native_frame_width()result(n) bind(c)
  n=width*render_scale
 end function
 integer(c_int) function native_frame_height()result(n) bind(c)
  n=height*render_scale
 end function
 subroutine native_visibility(a) bind(c)
  integer(c_int),intent(out)::a(4)
  a=0;a(1)=page
 end subroutine
 subroutine native_file(a,n) bind(c)
  integer(c_int),value::n
  integer(c_int8_t),intent(in)::a(n)
  integer::ok
  ok=native_therapy_file(a,n)
 end subroutine
 subroutine draw_therapy_chart(r)
  type(therapy_run),intent(in)::r
  call allocate_frame(width,height,bg)
  call interactive_graph(r,130,230,width-440,height-480,2)
 end subroutine
 function therapy_value(i) result(s)
  integer,intent(in)::i
  character(len=40)::s
  real(c_double)::v,decoded
  integer::digits,pos
  logical::ok
  v=0
  select case(i)
  case(1);v=tp%samples
  case(2);v=tp%extracts
  case(3);v=tp%reps
  case(4);v=tp%cycles
  case(5);v=tp%batches
  case(6);v=tp%seed
  case(7:10);v=tp%controls(i-6)
  case(11);v=tp%targetcq
  case(12);v=tp%refcq
  case(13);v=tp%efficiency
  case(14);v=tp%threshold
  case(15);v=tp%rt_yield
  case(16);v=tp%rep_sd
  case(17);v=tp%minrep
  case(18);v=tp%speed
  case(19);v=tp%copyfactor
  case(20);v=tp%fault
  case(21);v=tp%std_m
  case(22);v=tp%std_b
  case(23);v=tp%dna_ng
  case(24);v=tp%plex_shift
  end select
  ! counts, seeds and scenario numbers are whole numbers and are shown without decimals
  if(integer_field(i))then
   s=integer_text(nint(v))
  else
   do digits=3,9
    s=real_text(v,digits);pos=1
    call json_number(s,len_trim(s),pos,decoded,ok)
    if(ok.and.transfer(decoded,0_c_int64_t)==transfer(v,0_c_int64_t))return
   end do
   s=profile_decimal(v)
  end if
 end function
 logical function integer_field(i)
  integer,intent(in)::i
  integer_field=(i>=1.and.i<=10).or.i==17.or.i==20
 end function
 ! r7: lightens or darkens a gene colour so that each sample of that gene is distinguishable.
 function shade(c,i,n) result(o)
  integer(c_int32_t),intent(in)::c
  integer,intent(in)::i,n
  integer(c_int32_t)::o
  integer::rr,gg,bb
  real(c_double)::f
  f=1d0
  if(n>1)f=0.55d0+0.85d0*real(i-1,c_double)/real(n-1,c_double)
  bb=int(ibits(c,16,8)*f);gg=int(ibits(c,8,8)*f);rr=int(ibits(c,0,8)*f)
  o=rgba(min(255,rr),min(255,gg),min(255,bb),255)
 end function
 ! r7: legend with the series colour of each gene and a clickable show/hide chip.
 function series_colour(g) result(c)
  integer,intent(in)::g
  integer(c_int32_t)::c
  integer(c_int32_t)::pal(7)
  pal=[orange,cyan,purple,rgba(80,220,120,255),rgba(255,210,70,255),rgba(160,150,255,255),rgba(255,100,120,255)]
  c=pal(max(1,min(7,g)))
 end function
 function sample_label(r) result(t)
  type(therapy_run),intent(in)::r
  character(len=64)::t
  integer::s
  s=max(1,min(max(1,r%ns),review_sample));t=r%samples(s)
  if(len_trim(t)==0)t='S'//trim(integer_text(s))
  t=trim(t)//'  ('//trim(integer_text(s))//' / '//trim(integer_text(max(1,r%ns)))//')'
 end function
 function available_genes(r) result(mask)
  type(therapy_run),intent(in)::r
  logical::mask(7)
  integer::w,g
  mask=.false.
  if(r%virtual/=0)then
   mask(1:r%p%nref+1)=.true.
  else
   do w=1,r%nm
    if(r%npnt(w)<=0)cycle
    g=gene_index(r,r%target(w))
    if(g>=1.and.g<=7)mask(g)=.true.
   end do
  end if
 end function
 function selected_genes() result(mask)
  logical::mask(7)
  mask=.false.
  if(active)then
   mask=available_genes(tr)
  else if(chosen>0)then
   mask=available_genes(hist(chosen))
  end if
 end function
 logical function can_show_genes(which)
  integer,intent(in)::which
  logical::mask(7)
  mask=selected_genes()
  can_show_genes=any(mask)
  if(which==1)can_show_genes=mask(1)
  if(which==2)can_show_genes=any(mask(2:7))
 end function
 subroutine chart_legend(r)
  type(therapy_run),intent(in)::r
  call chart_legend_box(r,80,172,width-220)
 end subroutine
 ! r16: the same legend, placed where the caller wants it, so the story chapters can carry it too.
 ! role_w is worked out before the loop: it was read one iteration too early before.
 subroutine chart_legend_box(r,x0,y,span)
  type(therapy_run),intent(in)::r
  integer,intent(in)::x0,y,span
  integer::g,x,role_w,index_on_screen
  logical::mask(7)
  character(len=48)::t
  mask=available_genes(r);index_on_screen=0
  role_w=max(150,min(230,span/max(1,count(mask))-8))
  do g=1,r%p%nref+1
   if(.not.mask(g))cycle
   x=x0+index_on_screen*(role_w+8);index_on_screen=index_on_screen+1
   ! the legend names the optical filter and the tube, so a multiplex panel is readable
   t=trim(r%p%genes(g))//'  '//trim(r%p%channels(g))
   t=trim(t)//'  W'//trim(integer_text(r%p%tube(g)))
   ! the chip is drawn first so that the swatch and the name stay readable on top of it
   call button(1031,g,'',x-8,y,role_w,30,.true.)
   if(gene_show(g))then
    call soft_panel(x-8,y,role_w,30,15,rgba(44,30,44,255))
    call rectangle(x,y+9,24,13,series_colour(g))
    call label(trim(t),x+32,y+5,ink,1)
   else
    call soft_panel(x-8,y,role_w,30,15,rgba(26,20,26,255))
    call rectangle(x,y+9,24,13,rgba(86,76,86,255))
    call label(trim(t)//' off',x+32,y+5,rgba(120,110,120,255),1)
   end if
  end do
 end subroutine
 ! r7: ticks where each plotted series crosses the threshold, plus a compact Cq list inside the
 ! plot so the quantification cycles are readable even with every sample on the same axes.
 subroutine cq_markers(r)
  type(therapy_run),intent(in)::r
  integer::k,n,total,nrow,x0,y0,rowh_,shown
  real(c_double)::avg,sdv,px,dx,ybot
  character(len=48)::t
  if(.not.show_cq.or.series_n==0)return
  if(chart_cfg(9)<=0)return
  dx=chart_cfg(4)-chart_cfg(3);if(dx<=0)return
  ybot=chart_cfg(8)+chart_cfg(10)
  do k=1,min(series_n,32)
   call group_stats(r,series_si(k),series_gene(k),avg,sdv,n,total)
   if(n==0.or.avg<=0)cycle
   px=chart_cfg(7)+(avg-chart_cfg(3))/dx*chart_cfg(9)
   if(px<chart_cfg(7).or.px>chart_cfg(7)+chart_cfg(9))cycle
   call rectangle(nint(px),nint(ybot)-16,2,16,series_colour(series_gene(k)))
  end do
  ! the list sits in the empty upper-left corner of the plot
  nrow=min(series_n,14);rowh_=26;x0=nint(chart_cfg(7))+26;y0=nint(chart_cfg(8))+18
  call soft_panel(x0-14,y0-10,360,nrow*rowh_+54,16,panel)
  call label('Cq - threshold crossing',x0,y0,orange,1)
  shown=0
  do k=1,min(series_n,32)
   if(shown>=nrow)exit
   call group_stats(r,series_si(k),series_gene(k),avg,sdv,n,total)
   shown=shown+1
   t=trim(r%p%genes(series_gene(k)))
   if(all_samples)t=trim(t)//'  '//trim(sample_code(r,series_si(k)))
   call rectangle(x0,y0+26+(shown-1)*rowh_+6,18,9,series_colour(series_gene(k)))
   call label(trim(t),x0+28,y0+26+(shown-1)*rowh_,ink,1)
   if(n>0.and.avg>0)then
    call label(trim(real_text(avg,2)),x0+248,y0+26+(shown-1)*rowh_,cyan,1)
   else
    call label('none',x0+248,y0+26+(shown-1)*rowh_,rgba(150,140,150,255),1)
   end if
  end do
  if(series_n>nrow)call label('+'//trim(integer_text(series_n-nrow))//' more - filter genes to see them',x0,y0+26+nrow*rowh_,purple,1)
 end subroutine
 function sample_code(r,si) result(t)
  type(therapy_run),intent(in)::r
  integer,intent(in)::si
  character(len=64)::t
  t=''
  if(si>=1.and.si<=max(1,r%ns))t=r%samples(si)
  if(len_trim(t)==0)t='S'//trim(integer_text(si))
 end function
 ! r7: read-out of the curve nearest the pointer - gene, sample code, cycle, signal and mean Cq.
 subroutine hover_begin(x0,y0,x1,y1)
  real(c_double),intent(in)::x0,y0,x1,y1
  hit_box=[x0,y0,x1,y1];hit_dist=1d30;hover_count=0;hover_first=0
 end subroutine
 logical function hover_inside() result(ok)
  ok=hover_x>=hit_box(1).and.hover_x<=hit_box(3).and.hover_y>=hit_box(2).and.hover_y<=hit_box(4)
 end function
 subroutine hover_record(id,name,target,si,g,role,cycle,value,cq,px,py,oldx,oldy,oldvalue,oldcycle)
  integer,intent(in)::id,si,g,role,cycle,oldcycle
  character(len=*),intent(in)::name,target
  real(c_double),intent(in)::value,cq,px,py,oldx,oldy,oldvalue
  real(c_double)::u,d,xx,yy,v,denom
  integer::cy
  if(id<1.or.id>1024.or..not.hover_inside())return
  xx=px;yy=py;v=value;cy=cycle
  d=(px-hover_x)**2+(py-hover_y)**2
  if(oldcycle>0)then
   denom=(px-oldx)**2+(py-oldy)**2
   if(denom>0)then
    u=max(0d0,min(1d0,((hover_x-oldx)*(px-oldx)+(hover_y-oldy)*(py-oldy))/denom))
    d=(oldx+u*(px-oldx)-hover_x)**2+(oldy+u*(py-oldy)-hover_y)**2
    if(u<.5d0)then
     xx=oldx;yy=oldy;v=oldvalue;cy=oldcycle
    end if
   end if
  end if
  if(d>=hit_dist(id))return
  hit_dist(id)=d;hit_cycle(id)=cy;hit_value(id)=v;hit_cq(id)=cq;hit_x(id)=xx;hit_y(id)=yy
  hit_name(id)=name;hit_target(id)=target;hit_sample(id)=si;hit_gene(id)=g;hit_role(id)=role
 end subroutine
 subroutine draw_hover()
  integer::i,j,n,rows,bx,by,bw,bh,lo,order(1024),tmp,y
  real(c_double)::best
  character(len=150)::txt
  if(.not.hover_inside())return
  best=minval(hit_dist);if(best>196d0)return
  n=0
  do i=1,1024
   if(hit_dist(i)<=min(196d0,best+9d0))then
    n=n+1;order(n)=i
   end if
  end do
  do i=1,n
   do j=i+1,n
    if(hit_dist(order(j))<hit_dist(order(i)))then
     tmp=order(i);order(i)=order(j);order(j)=tmp
    end if
   end do
  end do
  hover_count=n;if(n==0)return
  hover_first=order(1)
  rows=min(n,min(4,max(1,int((hit_box(4)-hit_box(2)-50)/44))))
  bw=min(580,width-100);bh=60+44*rows
  lo=60;if(page==107)lo=350
  bx=max(lo,min(width-bw-20,nint(hover_x)+18))
  if(bx<=hover_x.and.bx+bw>=hover_x)bx=max(lo,nint(hover_x)-bw-18)
  by=max(nint(hit_box(2)),min(nint(hit_box(4))-bh,nint(hover_y)+16))
  call soft_panel(bx-2,by-2,bw+4,bh+4,12,purple)
  call soft_panel(bx,by,bw,bh,10,panel)
  txt='CURVE READOUT';if(n>1)txt='OVERLAPPING TRACES ('//trim(integer_text(n))//')'
  call label(trim(txt),bx+14,by+9,orange,1)
  do j=1,rows
   i=order(j);y=by+34+(j-1)*44
   call label(trim(hit_name(i)),bx+14,y,ink,1)
   txt=trim(hit_target(i))//' | Cq '//trim(cq_text(hit_cq(i)))//' | cycle '//trim(integer_text(hit_cycle(i)))
   call label(trim(txt),bx+14,y+20,cyan,1)
   call rectangle(nint(hit_x(i))-3,nint(hit_y(i))-3,7,7,purple)
  end do
  if(n>rows)then
   txt='+'//trim(integer_text(n-rows))//' traces; separate them using gene/sample filters in Explore.'
   call label(trim(txt),bx+14,by+bh-20,purple,1)
  end if
 end subroutine
 subroutine native_chart_hover(a) bind(c)
  integer(c_int),intent(out)::a(6)
  a=0;a(1)=hover_count
  if(hover_first>0)then
   a(2:6)=[hit_sample(hover_first),hit_gene(hover_first),hit_cycle(hover_first),hit_role(hover_first),page]
  end if
 end subroutine
 real(c_double) function native_chart_hover_cq() result(v) bind(c)
  v=0;if(hover_first>0)v=hit_cq(hover_first)
 end function
 subroutine hover_readout(r)
  type(therapy_run),intent(in)::r
  integer::k,c,w,j,countv,n,total,si,g,prevcycle
  real(c_double)::sumv,px,py,dx,dy,avg,sdv,prevx,prevy,prevvalue
  if(chart_cfg(9)<=0.or.chart_cfg(10)<=0.or.series_n==0)return
  call hover_begin(chart_cfg(7),chart_cfg(8),chart_cfg(7)+chart_cfg(9),chart_cfg(8)+chart_cfg(10))
  if(.not.hover_inside())return
  dx=chart_cfg(4)-chart_cfg(3);dy=chart_cfg(6)-chart_cfg(5)
  if(dx<=0.or.dy<=0)return
  do k=1,min(series_n,32)
   g=series_gene(k);si=series_si(k);prevcycle=0;prevx=0;prevy=0;prevvalue=0
   call group_stats(r,si,g,avg,sdv,n,total)
   do c=1,r%ncy
    sumv=0;countv=0
    do w=1,r%nm
     if(r%si(w)/=si.or.r%role(w)/=0.or.gene_index(r,r%target(w))/=g)cycle
     do j=1,r%npnt(w)
      if(nint(r%x(j,w))/=c)cycle
      sumv=sumv+r%y(j,w);countv=countv+1
     end do
    end do
    if(countv==0)cycle
    sumv=sumv/countv
    px=chart_cfg(7)+(real(c,c_double)-chart_cfg(3))/dx*chart_cfg(9)
    py=chart_cfg(8)+chart_cfg(10)-(sumv-chart_cfg(5))/dy*chart_cfg(10)
    call hover_record(k,r%samples(si),r%p%genes(g),si,g,0,c,sumv,avg,px,py,prevx,prevy,prevvalue,prevcycle)
    prevx=px;prevy=py;prevvalue=sumv;prevcycle=c
   end do
  end do
  call draw_hover()
 end subroutine
 ! r7: extraction and replicate index of a sample well, as E<extraction>R<replicate>
 function well_sub(k) result(t)
  integer,intent(in)::k
  character(len=12)::t
  integer::e,r
  e=1+(max(1,k)-1)/max(1,tp%reps);r=1+mod(max(1,k)-1,max(1,tp%reps))
  t='E'//trim(integer_text(e))//' R'//trim(integer_text(r))
 end function
 ! r7: plate map of the designed experiment. Wells follow the same order the run fills them, so
 ! what is drawn here is the plate the next run produces. 96 wells per plate, further plates paged.
 ! r7: names the demonstration limit a refused entry ran into, so the warning can explain it.
 function demo_cap_note(p) result(t)
  type(therapy_profile),intent(in)::p
  character(len=90)::t
  t=''
  if(p%samples>12)t='This build simulates at most 12 samples.'
  if(p%extracts>3)t='This build simulates at most 3 extractions per sample.'
  if(p%reps>6)t='This build simulates at most 6 PCR replicates.'
  if(p%nref>6)t='This build simulates at most 6 reference genes.'
  if(any(p%controls>6))t='This build simulates at most 6 control reactions of each kind.'
  if(p%cycles>tc)t='This build simulates at most '//trim(integer_text(tc))//' cycles.'
  if(p%batches>th)t='This build simulates at most '//trim(integer_text(th))//' virtual runs in a row.'
  ! a field cap is the more useful message; the total is only reported when no single field is over
  if(len_trim(t)==0.and.planned_wells(p)>384)t='That design needs '//trim(integer_text(planned_wells(p)))//' reactions; the limit is 384.'
  if(len_trim(t)==0.and.planned_readings(p)>tm)t='That design takes '//trim(integer_text(planned_readings(p)))//' optical readings; the limit is '//trim(integer_text(tm))//'.'
 end function
 subroutine cue(k)
  integer,intent(in)::k
  sound_cue=k;sound_seq=sound_seq+1
 end subroutine
 ! r16: a gene's reaction tube. Genes sharing a tube are amplified together and must sit on
 ! different filters, so a move that would clash on a filter is refused.
 subroutine set_panel_layout(kind)
  integer,intent(in)::kind
  type(therapy_profile)::q
  integer::i
  q=tp
  do i=1,7
   select case(kind)
   case(1);q%tube(i)=i
   case(2);q%tube(i)=(i+1)/2
   case(3);q%tube(i)=1
   case default;return
   end select
  end do
  if(profile_ok(q))then
   tp=q;tmessage=trim(tube_summary())
  else
   tmessage='Layout refused: check duplicate channels and reaction / reading limits. Existing panel retained.';call cue(4)
  end if
 end subroutine
 function recipe_edit_value(id) result(txt)
  integer,intent(in)::id
  character(len=40)::txt
  integer::g,j
  real(c_double)::v
  v=0
  select case(id)
  case(401);v=tp%rx_volume
  case(402);v=tp%template_ul
  case(403);v=tp%mix_stock_x
  case(404);v=tp%excess_pct
  case(405);v=tp%dead_ul
  case(501:542)
   g=(id-501)/6+1;j=mod(id-501,6)+1
   if(j<=3)then
    v=tp%oligo_stock(j,g)
   else
    v=tp%oligo_final(j-3,g)
   end if
  ! r17: the thermal cycling protocol
  case(701:749);g=(id-701)/7+1;j=mod(id-701,7)+1;v=100d0*matrix_view%cross_matrix(g,j)
  case(601);v=tp%rt_c
  case(602);v=tp%rt_s
  case(603);v=tp%act_c
  case(604);v=tp%act_s
  case(605);v=tp%den_c
  case(606);v=tp%den_s
  case(607);v=tp%ann_c
  case(608);v=tp%ann_s
  case(609);v=tp%ramp_c_s
  case(610);v=tp%lid_c
  end select
  ! r17: holds are whole seconds and temperatures one decimal; only the planning volumes
  ! and concentrations need four
  select case(id)
  case(602,604,606,608);txt=real_text(v,0)
  case(609);txt=real_text(v,6)
  case(601,603,605,607,610);txt=real_text(v,1)
  case default;txt=real_text(v,4)
  end select
 end function
 subroutine numeric_character(buf,key,cp)
  character(*),intent(inout)::buf
  integer,intent(in)::key,cp
  integer::k,c
  k=len_trim(buf)
  if(key==8)then
   if(k>0)buf(k:k)=' '
   return
  end if
  c=cp
  if(c==0)then
   select case(key)
   case(48:57,65:90);c=key
   case(96:105);c=key-48
   case(190,110);c=46
   case(189,109);c=45
   end select
  end if
  if(c==0)return
  if(k>=len(buf))then
   buf(len(buf):)='?'
  else if(c>=33.and.c<=126)then
   buf(k+1:k+1)=achar(c)
  else
   buf(k+1:k+1)='?'
  end if
 end subroutine
 subroutine recipe_key(value,cp)
  integer,intent(in)::value,cp
  type(therapy_profile)::q
  integer::k,pos,g,j
  real(c_double)::v
  logical::ok
  if(value==27)then
   therapy_edit=0;tmessage='Edit cancelled. Previous value retained.';return
  end if
  if(value/=13)then
   call numeric_character(edit_buffer,value,cp)
   return
  end if
  if(edit_buffer==recipe_initial_buffer)then
   therapy_edit=0
   tmessage='Previous value retained.'
   return
  end if
  pos=1;call json_number(edit_buffer,len_trim(edit_buffer),pos,v,ok)
  if(.not.ok.or.pos<=len_trim(edit_buffer))then
   tmessage='Enter a valid number. Previous value retained.';return
  end if
  q=tp;k=therapy_edit
  select case(k)
  case(401);q%rx_volume=v
  case(402);q%template_ul=v
  case(403);q%mix_stock_x=v
  case(404);q%excess_pct=v
  case(405);q%dead_ul=v
  case(501:542)
   g=(k-501)/6+1;j=mod(k-501,6)+1
   if(j<=3)then
    q%oligo_stock(j,g)=v
   else
    q%oligo_final(j-3,g)=v
   end if
  case(701:749)
   if(v<0.or.v>100)then
    tmessage='Crosstalk must be 0 to 100 percent. Existing value retained.';therapy_edit=0;call cue(4);return
   end if
   g=(k-701)/7+1;j=mod(k-701,7)+1
   if(g==j.or.g>cross_n(matrix_view).or.j>cross_n(matrix_view))return
   matrix_view%cross_matrix(g,j)=v/100d0
   if(.not.commit_matrix())return
   q=tp
  case(601);q%rt_c=v
  case(602);q%rt_s=v
  case(603);q%act_c=v
  case(604);q%act_s=v
  case(605);q%den_c=v
  case(606);q%den_s=v
  case(607);q%ann_c=v
  case(608);q%ann_s=v
  case(609);q%ramp_c_s=v
  case(610);q%lid_c=v
  end select
  ok=calculator_fields_ok(q)
  if(ok)ok=cycling_fields_ok(q)
  if(ok)ok=cross_ok(q)
  if(ok)then
   tp=q
   tmessage='Planning value applied. Volumes and temperatures do not change synthetic kinetics.'
   if(k>=701.and.k<=749)tmessage='Directed crosstalk percentage applied. Enable the custom matrix before starting the next virtual run.'
  else
   tmessage='Invalid planning value; no change. Stocks must be positive, template below total volume, '// &
    'annealing below denaturation.';call cue(4)
  end if
  therapy_edit=0
 end subroutine
 subroutine recipe_field(id,title,x,y,w)
  integer,intent(in)::id,x,y,w
  character(len=*),intent(in)::title
  character(len=30)::t
  call label(title,x,y,purple,1)
  t=trim(recipe_edit_value(id));if(therapy_edit==id)t=trim(edit_buffer)//'_'
  call button(1452,id,trim(t),x,y+21,w,30,.not.active)
 end subroutine
 subroutine draw_recipe_page()
  integer::t,n,g,j,y,x,row,cw
  real(c_double)::v(24),mult
  logical::ok
  character(len=150)::txt
  character(len=20),parameter::titles(5)=[character(len=20)::'Total / uL','Template / uL','Master mix stock / X','Extra common mix / %','Dead common mix / uL']
  character(len=16),parameter::cols(6)=[character(len=16)::'F stock uM','R stock uM','P stock uM','F final uM','R final uM','P final uM']
  recipe_rank=max(1,min(recipe_rank,tube_count(tp)));t=tube_id(tp,recipe_rank)
  call reaction_recipe(tp,t,v,n,mult,ok)
  call label('REACTION CALCULATOR / EDITABLE PLANNING',60,168,orange,2)
  call button(1044,1,'Singleplex',60,215,155,38,.not.active)
  call button(1044,2,'Multiplex pairs',225,215,180,38,.not.active)
  call button(1044,3,'Multiplex: all in one',415,215,220,38,.not.active)
  call button(1451,-1,'Previous tube',660,215,160,38,recipe_rank>1)
  call button(1451,1,'Next tube',830,215,140,38,recipe_rank<tube_count(tp))
  call label('W'//trim(integer_text(t))//' / '//trim(integer_text(tube_count(tp)))//' tube recipes',990,224,cyan,1)
  cw=min(230,(width-130)/5)
  do j=1,5
   call recipe_field(400+j,trim(titles(j)),60+(j-1)*cw,270,cw-16)
  end do
  call label('Assay / channel',60,352,purple,1)
  do j=1,6
   call label(trim(cols(j)),260+(j-1)*105,352,purple,1)
  end do
  call label('F / R / probe uL per reaction',925,352,purple,1)
  row=0
  do g=1,tp%nref+1
   if(tp%tube(g)/=t)cycle
   y=382+row*36;row=row+1
   call label(trim(tp%genes(g))//' / '//trim(tp%channels(g)),60,y+7,ink,1)
   do j=1,6
    x=260+(j-1)*105;txt=trim(recipe_edit_value(501+(g-1)*6+j-1))
    if(therapy_edit==501+(g-1)*6+j-1)txt=trim(edit_buffer)//'_'
    call button(1452,501+(g-1)*6+j-1,trim(txt),x,y,93,30,.not.active)
   end do
   txt=trim(real_text(v(3+3*(g-1)),3))//' / '//trim(real_text(v(4+3*(g-1)),3))//' / '//trim(real_text(v(5+3*(g-1)),3))
   call label(trim(txt),925,y+7,cyan,1)
  end do
  y=390+max(2,row)*36
  if(ok)then
   txt='Per reaction: water '//trim(real_text(v(1),3))//' + master mix '//trim(real_text(v(2),3))//' + oligos '// &
    trim(real_text(sum(v(3:23)),3))//' + template/control '//trim(real_text(v(24),3))//' = '//trim(real_text(sum(v),3))//' uL'
   call label(trim(txt),60,y,ink,1)
   txt='W'//trim(integer_text(t))//': '//trim(integer_text(n))//' reactions across '//trim(integer_text(tp%batches))// &
    ' run(s); common-mix equivalents '//trim(real_text(mult,3))//'; dispense '//trim(real_text(tp%rx_volume-tp%template_ul,3))//' uL per well.'
   call label(trim(txt),60,y+28,cyan,1)
   txt='Pooled common mix: water '//trim(real_text(v(1)*mult,3))//' uL; master mix '//trim(real_text(v(2)*mult,3))// &
    ' uL; total '//trim(real_text((tp%rx_volume-tp%template_ul)*mult,3))//' uL. CSV lists every oligo and tube.'
   call label(trim(txt),60,y+56,cyan,1)
  else
   call label('INVALID RECIPE: water deficit '//trim(real_text(-v(1),3))//' uL. Reduce components or increase total volume.',60,y,orange,1)
  end if
  call label('Add specimens and controls separately. NTC: replace template with water. No sample pooling or validated assay recipe.',60,y+90,purple,1)
  call label('Cstock * Vstock = Cfinal * Vreaction. Defaults are teaching assumptions; volumes do not alter the assay kinetics.',60,y+116,purple,1)
  call label('Click a concentration or volume; type a value; Enter applies, Escape cancels. Concentrations in uM (1 uM = 1000 nM).',60,height-111,cyan,1)
  call button(1008,0,'Back to configuration',60,height-65,240,42,.true.)
  call button(1453,0,'Download all tube recipes / CSV',320,height-65,320,42,ok)
  call button(1003,0,'Save JSON profile',660,height-65,220,42,.true.)
 end subroutine
 subroutine cycle_tube(g)
  integer,intent(in)::g
  integer::i,t
  type(therapy_profile)::q
  do i=1,tp%nref+1
   t=1+mod(tp%tube(g)-1+i,tp%nref+1)
   q=tp;q%tube(g)=t
   if(profile_ok(q))then
    tp=q;tmessage=trim(tube_summary());return
   end if
  end do
  tmessage='No other tube is free for this filter. Change the filter first.'
 end subroutine
 ! r16: two presets - assays paired two at a time, which is how a panel is really run
 ! (four assays are two duplexes, five are two duplexes and a singleplex), and plain
 ! singleplex. Anything deeper is set per assay rather than reached by pressing a button.
 subroutine next_layout()
  type(therapy_profile)::q
  integer::i,n
  n=tube_count(tp)
  q=tp
  if(n==q%nref+1)then
   do i=1,7
    q%tube(i)=(i+1)/2                         ! singleplex -> duplex pairs
   end do
  else
   do i=1,7
    q%tube(i)=i                               ! anything else -> singleplex
   end do
  end if
  if(profile_ok(q))then
   tp=q;tmessage=trim(tube_summary())
  else
   tmessage='That layout needs a different filter on at least one assay.'
  end if
 end subroutine
 ! r16: plain-language description of the tubes and the filters in each
 ! r16: one line per reaction tube: which primer/probe sets it carries and on which filters
 function tube_line(n) result(t)
  integer,intent(in)::n
  character(len=90)::t
  integer::w,g,k
  logical::first
  t='';k=0
  do w=1,7
   first=.true.
   do g=1,tp%nref+1
    if(tp%tube(g)/=w)cycle
    if(first)then
     k=k+1;first=.false.
     if(k/=n)exit
     t='W'//trim(integer_text(w))//':  '//trim(tp%genes(g))//' / '//trim(tp%channels(g))
    else
     if(k/=n)cycle
     t=trim(t)//'  +  '//trim(tp%genes(g))//' / '//trim(tp%channels(g))
    end if
   end do
   if(k==n.and..not.first)return
  end do
 end function
 function tube_summary() result(t)
  character(len=160)::t
  integer::w,g,n
  logical::first
  t='';n=0
  do w=1,7
   first=.true.
   do g=1,tp%nref+1
    if(tp%tube(g)/=w)cycle
    if(first)then
     n=n+1
     ! trim() would swallow a separator added on its own, so it is written with the text
     if(n>1)then
      t=trim(t)//'    W'//trim(integer_text(w))//': '//trim(tp%genes(g))//'/'//trim(tp%channels(g))
     else
      t='W'//trim(integer_text(w))//': '//trim(tp%genes(g))//'/'//trim(tp%channels(g))
     end if
     first=.false.
    else
     t=trim(t)//' + '//trim(tp%genes(g))//'/'//trim(tp%channels(g))
    end if
   end do
  end do
  t=trim(integer_text(tube_count(tp)))//' tube(s) per replicate   '//trim(t)
 end function
 subroutine cycle_channel(g)
  integer,intent(in)::g
  character(len=8),parameter::dyes(8)=[character(len=8)::'FAM','VIC','HEX','ROX','Cy5','TexasRed','ATTO700','JOE']
  integer::i,k
  type(therapy_profile)::p
  p=tp;k=1
  do i=1,8
   if(trim(upper(p%channels(g)))==trim(upper(dyes(i))))k=i
  end do
  do i=1,8
   p%channels(g)=dyes(1+mod(k-1+i,8))
   if(profile_ok(p))then
    tp=p;return
   end if
  end do
 end subroutine
 ! r17: the fault catalogue, after the MISSY R2 F90 scenario pages, written for this assay.
 ! Each scenario says what breaks, what it does to the curves, and which control catches it.
 ! r17: the thermal cycling protocol, after the MISSY R2 F90 thermal pages. It documents
 ! the protocol the run represents and gives the run time; the kinetics never read it.
 subroutine draw_protocol_page()
  integer::y,x,mins,secs
  real(c_double)::tt
  character(len=90)::t
  nb=0
  call label('Thermal cycling protocol',60,166,orange,2)
  call label('What the run represents on an instrument. Exported as RDML thermalCyclingConditions.'// &
   '  The synthetic kinetics do not read these values: changing a temperature does not move a Cq.',60,208,purple,1)
  y=252;x=60
  if(tp%mode==1)then
   call label('Reverse transcription',x,y,cyan,1)
   call recipe_field(601,'Temperature / C',x,y+24,150)
   call recipe_field(602,'Hold / s',x+170,y+24,150)
   y=y+104
  end if
  call label('Polymerase activation',x,y,cyan,1)
  call recipe_field(603,'Temperature / C',x,y+24,150)
  call recipe_field(604,'Hold / s',x+170,y+24,150)
  y=y+104
  call label('Denaturation, every cycle',x,y,cyan,1)
  call recipe_field(605,'Temperature / C',x,y+24,150)
  call recipe_field(606,'Hold / s',x+170,y+24,150)
  y=y+104
  call label('Annealing and extension, data collected',x,y,cyan,1)
  call recipe_field(607,'Temperature / C',x,y+24,150)
  call recipe_field(608,'Hold / s',x+170,y+24,150)
  x=460;y=252
  call label('Instrument',x,y,cyan,1)
  call recipe_field(609,'Ramp rate / C per s',x,y+24,180)
  call recipe_field(610,'Heated lid / C',x+200,y+24,150)
  y=y+104
  call label('The protocol',x,y,cyan,1)
  t=trim(integer_text(tp%cycles))//' cycles of '//trim(real_text(tp%den_c,0))//' C for '// &
   trim(real_text(tp%den_s,0))//' s, then '//trim(real_text(tp%ann_c,0))//' C for '// &
   trim(real_text(tp%ann_s,0))//' s'
  call label(trim(t),x,y+26,ink,1)
  tt=protocol_seconds(tp);mins=int(tt)/60;secs=int(tt)-60*mins
  call label('Programmed time: '//trim(integer_text(mins))//' min '//trim(integer_text(secs))//' s'// &
   '  (holds + ramps)' ,x,y+56,orange,1)
  call label('Initial heating and lid warm-up excluded.',x,y+82,purple,1)
  call label('Simulation pace is separate: '//trim(real_text(tp%speed,0))//' ms per cycle on screen.',x,y+108,purple,1)
  call label('One optical reading is taken per cycle, at the end of the annealing and extension step.',x,y+140,purple,1)
  call draw_programmed_cycle(460,530,min(780,width-490))
  call label('Teaching defaults. This is not a validated PRAME protocol and no kit, enzyme or additive is specified.', &
   60,height-108,purple,1)
  call button(1008,0,'Back to configuration',60,height-65,280,42,.true.)
 end subroutine
 subroutine draw_programmed_cycle(x,y,w)
  integer,intent(in)::x,y,w
  real(c_double)::ramp,elapsed,stage_s(5),temp(5),xp(5),yp(5),lo,hi,frac,now_c,px,py,clip(4)
  integer::stage,i,l
  integer(c_int32_t)::block_colour
  character(len=16),parameter::phase(4)=[character(len=16)::'Denaturation','Ramp to anneal','Extension','Return ramp']
  character(len=8)::action
  ! Show an interior repeated cycle. There is no return ramp after the last cycle.
  ramp=abs(tp%den_c-tp%ann_c)/max(.01d0,tp%ramp_c_s)
  stage_s(1)=0;stage_s(2)=tp%den_s;stage_s(3)=tp%den_s+ramp
  stage_s(4)=stage_s(3)+tp%ann_s;stage_s(5)=stage_s(4)+ramp
  if(stage_s(5)<=0)return
  elapsed=protocol_preview_ms/12000d0*stage_s(5)
  stage=1
  do while(stage<4)
   if(elapsed<stage_s(stage+1))exit
   stage=stage+1
  end do
  temp=[tp%den_c,tp%den_c,tp%ann_c,tp%ann_c,tp%den_c]
  frac=(elapsed-stage_s(stage))/max(1d-9,stage_s(stage+1)-stage_s(stage))
  now_c=temp(stage)+frac*(temp(stage+1)-temp(stage))
  lo=min(tp%ann_c,tp%den_c)-2;hi=max(tp%ann_c,tp%den_c)+2
  xp=x+170+(w-190)*stage_s/stage_s(5);yp=y+98-53*(temp-lo)/(hi-lo)
  px=xp(stage)+frac*(xp(stage+1)-xp(stage));py=yp(stage)+frac*(yp(stage+1)-yp(stage))
  clip=[real(x,c_double),real(y,c_double),real(x+w,c_double),real(y+142,c_double)]
  call rectangle(x,y,w,144,panel)
  call label('Programmed cycle  /  schematic',x+12,y+4,ink,1)
  action='Pause';if(.not.protocol_preview_play)action='Play'
  call button(1491,0,trim(action),x+w-94,y+4,84,30,.true.)
  ! The animated block colour represents the programmed setpoint, independent of sample kinetics.
  block_colour=rgba(90+nint(145*(now_c-lo)/(hi-lo)),115,137,255)
  call rectangle(x+14,y+50,134,8,orange)
  call label('Lid '//trim(real_text(tp%lid_c,0))//' C',x+16,y+25,purple,1)
  call rectangle(x+14,y+72,134,24,block_colour)
  do i=0,3
   l=x+25+31*i
   call rectangle(l-2,y+61,20,3,ink)
   call rectangle(l,y+65,16,15,cyan)
   call rectangle(l+3,y+80,10,5,cyan)
   call rectangle(l+6,y+85,4,3,cyan)
  end do
  do i=1,4
   call aa_line(xp(i),yp(i),xp(i+1),yp(i+1),purple,2d0,.false.,clip)
  end do
  call aa_line(xp(4),real(y+37,c_double),xp(4),real(y+103,c_double),orange,1d0,.true.,clip)
  call rectangle(nint(xp(4))-3,nint(yp(4))-3,7,7,orange)
  call rectangle(nint(px)-4,nint(py)-4,9,9,cyan)
  call label(trim(phase(stage))//'  '//trim(real_text(now_c,1))//' C',x+12,y+110,cyan,1)
  call label(trim(real_text(elapsed,1))//' s   |   orange mark: optical read',x+215,y+110,ink,1)
 end subroutine
 subroutine draw_fault_page()
  integer::i,y,rowh,col,x
  nb=0
  call label('Fault scenarios',60,166,orange,2)
  call button(1480,0,'Edit donor-to-receiver crosstalk',width-480,166,420,34,.not.active)
  call label('Seventeen teaching scenarios, after the MISSY R2 F90 case catalogue, written for this assay.'// &
   '  All effects are simulated.',60,208,purple,1)
  call label('Selected: '//trim(integer_text(tp%fault))//'.  '//trim(fault_name(tp%fault)),60,238,cyan,1)
  rowh=max(26,min(34,(height-430)/9))
  do i=0,16
   col=i/9;x=60+col*((width-160)/2)
   y=276+mod(i,9)*rowh
   call button(1461,i,'',x,y,(width-200)/2,rowh-4,tp%fault/=i)
   if(tp%fault==i)then
    call soft_panel(x,y,(width-200)/2,rowh-4,(rowh-4)/2,rgba(176,112,180,255))
    call label(trim(integer_text(i))//'.  '//trim(fault_name(i)),x+14,y+(rowh-28)/2,bg,1)
   else
    call soft_panel(x,y,(width-200)/2,rowh-4,(rowh-4)/2,rgba(44,30,44,255))
    call label(trim(integer_text(i))//'.  '//trim(fault_name(i)),x+14,y+(rowh-28)/2,ink,1)
   end if
  end do
  y=276+9*rowh+24
  call label('What breaks',60,y,orange,1)
  call label(trim(fault_mechanism(tp%fault)),60,y+26,ink,1)
  call label('What the curves show',60,y+62,orange,1)
  if(tp%fault==16.and.tp%cross_enabled==1)then
   call label('The enabled custom matrix replaces the uniform 10% preset. Only configured directed pairs contribute.',60,y+88,ink,1)
  else
   call label(trim(fault_signature(tp%fault)),60,y+88,ink,1)
  end if
  call label('What catches it',60,y+124,orange,1)
  call label(trim(fault_control(tp%fault)),60,y+150,cyan,1)
  call label('The scenario is applied when the next run starts. Synthetic teaching data; no instrument or assay is characterised.', &
   60,height-108,purple,1)
  call button(1008,0,'Back to configuration',60,height-65,280,42,.true.)
 end subroutine
 function plural_tube(n) result(t)
  integer,intent(in)::n
  character(len=6)::t
  t='tubes';if(n==1)t='tube'
 end function
 subroutine draw_plate_page()
  integer::k,role,si,rep,gene,wellno,tot,perplate,plates,nrow,ncol,r,c,x,y,cw,chh,x0,y0,i
  integer::wrole(384),wsi(384),wrep(384),wgene(384),wn,gg,ng,kk,step,room,lim,nduo,nsolo
  logical::wset(7,384)
  logical::ok
  integer(c_int32_t)::col
  character(len=120)::t
  character(len=24)::code
  character(len=40)::txt
  perplate=tp%plate;nrow=8;ncol=12
  if(tp%plate==384)then
   nrow=16;ncol=24
  end if
  tot=planned_wells(tp);plates=max(1,(tot+perplate-1)/perplate)
  plate_page=max(1,min(plates,plate_page))
  call label('Plate map - '//trim(integer_text(tot))//' reactions, '//trim(integer_text(planned_readings(tp)))//' optical readings',60,170,orange,2)
  ! r16: say the panel in words. Every extraction and every replicate of every sample is
  ! loaded with the same set of tubes; only the sample and the replicate number change.
  nduo=0;nsolo=0
  do gg=1,tube_count(tp)
   kk=0
   do k=1,tp%nref+1
    if(tube_rank(tp,k)==gg)kk=kk+1
   end do
   if(kk>1)nduo=nduo+1
   if(kk==1)nsolo=nsolo+1
  end do
  t=trim(integer_text(tube_count(tp)))//' tubes per replicate'
  if(nduo>0.and.nsolo>0)t=trim(integer_text(nduo))//' multiplex and '//trim(integer_text(nsolo))// &
   ' singleplex '//trim(plural_tube(nduo+nsolo))//' per replicate'
  if(nduo>0.and.nsolo==0)t=trim(integer_text(nduo))//' multiplex '//trim(plural_tube(nduo))//' per replicate'
  if(nduo==0)t='Singleplex: one primer/probe set per tube'
  call label(trim(t)//'.  Every extraction and replicate is loaded the same way.  Plate '// &
   trim(integer_text(plate_page))//' of '//trim(integer_text(plates))// &
   ', '//trim(integer_text(perplate))//' wells ('//trim(integer_text(nrow))//' x '//trim(integer_text(ncol))//').',60,215,purple,1)
  t=''
  do gg=1,tube_count(tp)
   if(len_trim(t)==0)then
    t=trim(tube_line(gg))
   else
    t=trim(t)//'     '//trim(tube_line(gg))
   end if
  end do
  call label(trim(t),60,240,cyan,1)
  wn=0;wrole=0;wsi=0;wrep=0;wgene=0;wset=.false.
  do k=1,planned_readings(tp)
   call layout_entry(tp,k,role,si,rep,gene,wellno,ok)
   if(.not.ok)cycle
   if(wellno<=(plate_page-1)*perplate.or.wellno>plate_page*perplate)cycle
   i=wellno-(plate_page-1)*perplate
   if(i<1.or.i>384)cycle
   wn=max(wn,i);wrole(i)=role;wsi(i)=si;wrep(i)=rep
   ! r16: a well can carry several primer/probe sets, so every assay in it is recorded
   if(gene>=1.and.gene<=7)wset(gene,i)=.true.
  end do
  x0=70;y0=288
  cw=max(28,min(150,(width-150)/ncol))
  chh=max(22,min(110,(height-y0-130)/nrow))
  do c=1,ncol
   if(cw>=44.or.mod(c,2)==1)call label(trim(integer_text(c)),x0+(c-1)*cw+cw/2-6,y0-28,purple,1)
  end do
  do r=1,nrow
   call label(achar(64+r),x0-26,y0+(r-1)*chh+chh/2-10,purple,1)
   do c=1,ncol
    i=(r-1)*ncol+c
    x=x0+(c-1)*cw;y=y0+(r-1)*chh
    if(i>wn.or.(wrole(i)==0.and.wsi(i)==0))then
     call soft_panel(x+2,y+2,cw-6,chh-6,8,rgba(26,18,24,255));cycle
    end if
    select case(wrole(i))
    case(0);col=rgba(90,60,96,255)
    case(1);col=rgba(150,55,70,255)
    case(2);col=rgba(90,70,150,255)
    case(3);col=rgba(50,120,70,255)
    case(4);col=rgba(150,100,40,255)
    end select
    call soft_panel(x+2,y+2,cw-6,chh-6,8,col)
    code=''
    select case(wrole(i))
    case(0)
     code=tp%scodes(min(12,max(1,wsi(i))))
     if(len_trim(code)==0)code='S'//trim(integer_text(wsi(i)))
    case(1);code='NTC'
    case(2);code='BLANK'
    case(3);code='POS'
    case(4);code='NO-RT'
    end select
    if(cw>=58)then
     call label(trim(code),x+8,y+6,ink,1)
     if(chh>46)then
      ! r16: list the assays this well carries. How many fit is worked out from the cell,
      ! and the last line is kept for the count of the ones that did not fit, inside the cell.
      ng=0
      do gg=1,tp%nref+1
       if(wset(gg,i))ng=ng+1
      end do
      step=18;if(chh>72)step=20
      room=max(1,(chh-36)/step)
      lim=room;if(ng>room)lim=room-1
      kk=0
      ! one line only, and more than one assay in the well: name the count rather than
      ! print a gene and then run out of cell for the ones left over
      if(lim<1.and.ng>1)then
       ! one line of room: name the assays if they fit, otherwise say how many share the well
       t=''
       do gg=1,tp%nref+1
        if(.not.wset(gg,i))cycle
        if(len_trim(t)==0)then
         t=trim(tp%genes(gg))
        else
         t=trim(t)//'+'//trim(tp%genes(gg))
        end if
       end do
       if(text_px(trim(t),1)>cw-16)t=trim(integer_text(ng))//' assays'
       call label(trim(t),x+8,y+28,cyan,1)
       ng=0
      end if
      do gg=1,tp%nref+1
       if(.not.wset(gg,i))cycle
       if(kk>=lim)exit
       kk=kk+1
       if(cw>=112)then
        call label(trim(tp%genes(gg))//' / '//trim(tp%channels(gg)),x+8,y+28+(kk-1)*step,rgba(230,220,235,255),1)
       else
        call label(trim(tp%genes(gg)),x+8,y+28+(kk-1)*step,rgba(230,220,235,255),1)
       end if
      end do
      if(ng>kk)call label('+'//trim(integer_text(ng-kk))//' more',x+8,y+28+kk*step,cyan,1)
     end if
     if(wrole(i)==0.and.cw>=120)call label(trim(well_sub(wrep(i))),x+cw-66,y+6,rgba(205,190,210,255),1)
     if(wrole(i)/=0.and.cw>=120)call label('r'//trim(integer_text(wrep(i))),x+cw-40,y+6,rgba(205,190,210,255),1)
    end if
   end do
  end do
  y=y0+nrow*chh+16
  call label('samples',110,y,rgba(200,170,210,255),1);call rectangle(70,y+4,28,14,rgba(90,60,96,255))
  call label('NTC',250,y,rgba(235,150,165,255),1);call rectangle(210,y+4,28,14,rgba(150,55,70,255))
  call label('extraction blank',360,y,rgba(170,160,235,255),1);call rectangle(320,y+4,28,14,rgba(90,70,150,255))
  call label('positive',600,y,rgba(140,220,170,255),1);call rectangle(560,y+4,28,14,rgba(50,120,70,255))
  call label('no-RT',740,y,rgba(235,195,130,255),1);call rectangle(700,y+4,28,14,rgba(150,100,40,255))
  if(cw<58)call label('wells are drawn small on a 384 plate; the codes are listed in the exported CSV',900,y,purple,1)
  txt='Switch to 384 wells';if(tp%plate==384)txt='Switch to 96 wells'
  call button(1041,0,trim(txt),760,height-65,220,42,.not.active)
  call button(1038,-1,'Previous plate',60,height-65,200,42,plate_page>1)
  call button(1038,1,'Next plate',270,height-65,180,42,plate_page<plates)
  call button(1008,0,'Back to configuration',470,height-65,280,42,.true.)
 end subroutine
 subroutine draw_therapy_page()
  type(wermke_assessment)::study
  integer::i,x,y,n,g,st,total,rowh,colw,sz,leftw,gridx,top,step_left,bh,cw,vw,margin,action_y,action_w,action_h
  real(c_double)::avg,sdv,d,f
  logical::vok
  character(len=180)::txt
  character(len=28),parameter::fields(24)=[character(len=28)::'Samples','Extractions / sample','PCR replicates','Cycles','Virtual runs','Seed', &
   'NTC / gene','Blank / gene','Positive / gene','No-RT / gene','Target baseline Cq','Reference baseline Cq','Amplification factor','Net threshold', &
   'RT yield fraction','Max replicate SD','Minimum valid replicates','Milliseconds / cycle','DNA calibration factor','Fault scenario (0-16)', &
   'Std curve slope (DNA)','Std Cq at 1 copy (DNA)','gDNA ng / reaction (DNA)','Multiplex Cq penalty']
  call label('PRAME TCR-T / RESEARCH ONLY',60,132,cyan,1)
  if(page==128)then
   call draw_investigation()
  else if(page==127)then
   call draw_noise_lab()
  else if(page==126)then
   call draw_core_pair()
  else if(page==125)then
   call draw_biopsy_selector()
  else if(page==124)then
   call draw_cell_product()
  else if(page==123)then
   call draw_tcell_track()
  else if(page==122)then
   call draw_well_point()
  else if(page==121)then
   call draw_inside_well()
  else if(page==120)then
   call draw_specimen_story()
  else if(page==119)then
   call draw_crosstalk_matrix()
  else if(page==118)then
   call draw_optical_qc()
  else if(page==115)then
   call draw_recipe_page()
  else if(page==114)then
   call draw_references()
  else if(page==111)then
   call draw_molecule_page()
  else if(page==100)then
   call label('PRAME TCR-T molecular assay research',60,175,orange,2)
   x=(width-150)/2
   call home_card(1009,'Measure PRAME expression','Compare PRAME RNA across samples using reference genes.',1,60,240,x,.not.active,purple);buttons(2,nb)=1
   call home_card(1009,'Track the engineered TCR','Follow the construct marker in DNA. An RNA preset is available.',2,90+x,240,x,.not.active,orange);buttons(2,nb)=2
   call home_card(1023,'Synthetic demos','PRAME-focused paper methods and explicit assumptions',3,60,385,x,.not.active,cyan)
   call home_card(1005,'Results and quality','Review controls, replicates and relative measurements',4,90+x,385,x,hn>0,purple)
   call home_card(1026,'3D scientific story','Body > PRAME peptide presentation > TCR > virtual RT-qPCR',5,60,530,width-150,.not.active,orange)
   call workbench_rail(.not.active)
  else if(page==108)then
   call draw_research_qc()
  else if(page==107)then
   call draw_story_page()
  else if(page==106)then
   call label('Synthetic demos',60,175,orange,2)
   call button(1025,0,'Download RDMLt examples',width-420,163,360,54,.true.)
   do i=1,6
    x=60+mod(i-1,2)*(width/2-30);y=235+((i-1)/2)*110
    call button(1024,i,trim(demo_titles(i)),x,y,width/2-65,80,.not.active)
   end do
  else if(page==101)then
   sz=max(2,min(4,width/900,height/440))
   margin=max(25,width/50)
   leftw=(width-2*margin)*34/100
   gridx=margin+leftw+margin
   colw=(width-margin-gridx)/2
   vw=colw/3
   action_h=max(40,18*sz+10)
   action_y=height-action_h-20
   action_w=(width-2*margin)/5
   top=208+42*sz
   step_left=max(23,(action_y-20-36*sz-top)/(tp%nref+11))
   bh=max(20,min(step_left-4,18*sz+10))
   rowh=(action_y-20-36*sz-top)/12
   cw=(leftw-12)/3
   if(tp%catalog==1)then
    call label('01   PRAME expression',margin,150,purple,sz+1)
    call label('Compare PRAME transcript levels across samples against your reference genes.',margin,155+18*(sz+1),ink,sz)
   else
    call label('02   Engineered TCR tracking',margin,150,orange,sz+1)
    if(tp%mode==2)then
     call label('Track construct DNA across samples. Select the TCR RNA preset to follow transcripts.',margin,155+18*(sz+1),ink,sz)
    else
     call label('Track construct transcripts across samples with the RNA assay.',margin,155+18*(sz+1),ink,sz)
    end if
   end if
   call button(1480,0,'Crosstalk matrix',width-margin-2*leftw/3,148,leftw/3-6,action_h,.not.active,sz)
   call label('Assay / primer-probe set',margin,top-18*sz,purple,fit_label('Assay / primer-probe set',sz,leftw/2))
   call label('Filter',margin+leftw/2,top-18*sz,purple,sz)
   call label('Tube',margin+3*leftw/4,top-18*sz,purple,sz)
   do i=1,tp%nref+1
    txt=trim(tp%genes(i))
    if(therapy_edit==100+i)txt=trim(edit_buffer)//'_'
    if(i==1)then
     txt='T  '//trim(txt)
    else
     txt='R'//trim(integer_text(i-1))//'  '//trim(txt)
    end if
    call button(1010,100+i,trim(txt),margin,top+(i-1)*step_left,leftw/2-5,bh,.not.active,min(sz,max(1,bh/18)))
    call button(1036,i,trim(tp%channels(i)),margin+leftw/2,top+(i-1)*step_left,leftw/4-5,bh,.not.active,min(sz,max(1,bh/18)))
    call button(1043,i,'W'//trim(integer_text(tp%tube(i))),margin+3*leftw/4,top+(i-1)*step_left,leftw-leftw*3/4,bh,.not.active,min(sz,max(1,bh/18)))
   end do
   y=top+(tp%nref+1)*step_left
   call label(trim(integer_text(tube_count(tp)))//' tube recipes; details in plate map / calculator',margin,y,cyan,fit_label('999 tube recipes; details in plate map / calculator',sz,leftw));y=y+step_left
   call button(1011,0,'Add reference',margin,y,leftw/2-4,bh,.not.active.and.tp%nref<6,min(sz,max(1,bh/18)))
   call button(1012,0,'Remove reference',margin+leftw/2,y,leftw/2,bh,.not.active.and.tp%nref>1,min(sz,max(1,bh/18)));y=y+step_left
   txt='RNA / RT-qPCR';if(tp%mode==2)txt='DNA / transgene qPCR'
   call button(1013,0,trim(txt),margin,y,leftw,bh,.not.active,min(sz,max(1,bh/18)));y=y+step_left
   txt='Layout: singleplex (one set per tube)'
   if(tube_count(tp)==1)txt='Layout: every set in one tube'
   if(tube_count(tp)>1.and.tube_count(tp)<tp%nref+1)txt='Layout: multiplex panel - '//trim(integer_text(tube_count(tp)))//' tubes'
   call button(1044,1,'Singleplex',margin,y,cw,bh,.not.active,min(sz,max(1,bh/18)))
   call button(1044,2,'Multiplex pairs',margin+cw+6,y,cw,bh,.not.active,min(sz,max(1,bh/18)))
   call button(1044,3,'All in one',margin+2*(cw+6),y,cw,bh,.not.active,min(sz,max(1,bh/18)));y=y+step_left
   call button(1034,0,'Patient / sample codes',margin,y,leftw,bh,.not.active,min(sz,max(1,bh/18)));y=y+step_left
   txt='Plate: 96 wells (8 x 12)';if(tp%plate==384)txt='Plate: 384 wells (16 x 24)'
   call button(1041,0,trim(txt),margin,y,leftw,bh,.not.active,min(sz,max(1,bh/18)));y=y+step_left
   call button(1037,0,'Plate map',margin,y,leftw,bh,.true.,min(sz,max(1,bh/18)))
   y=y+step_left
   call button(1460,0,'Fault scenarios: '//trim(integer_text(tp%fault)),margin,y,leftw,bh,.not.active,min(sz,max(1,bh/18)))
   y=y+step_left
   call button(1462,0,'Thermal cycling protocol',margin,y,leftw,bh,.not.active,min(sz,max(1,bh/18)))
   if(tp%catalog==2.or.tp%catalog==3)call button(1009,3,'TCR RNA preset',width-margin-leftw/3,148,leftw/3,action_h,.not.active,sz)
   do i=1,24
    x=gridx+((i-1)/12)*colw;y=top+mod(i-1,12)*rowh
    call label(trim(fields(i)),x,y+max(0,(rowh-18*sz)/2),purple,fit_label(trim(fields(i)),sz,colw-vw-12))
    txt=trim(therapy_value(i))
    if(therapy_edit==200+i)txt=trim(edit_buffer)//'_'
    call button(1010,200+i,trim(txt),x+colw-vw,y+2,vw-8,rowh-6,.not.active,min(sz,max(1,(rowh-6)/18)))
   end do
   if(therapy_edit>200.and.therapy_edit<=224)then
    txt='whole number'
    if(.not.integer_field(therapy_edit-200))txt='decimals allowed'
    txt=trim(fields(therapy_edit-200))//': '//trim(txt)//'. Enter applies, Escape cancels, Backspace deletes.'
    if(index(tmessage,'Enter a valid')==1.or.index(tmessage,'Invalid whole')==1)txt=tmessage
    call label(trim(txt),margin,action_y-20*sz,cyan,sz)
   else if(therapy_edit>0)then
    call label('Letters, digits, _ - . Enter applies, Escape cancels.',margin,action_y-20*sz,cyan,sz)
   end if
   if(therapy_edit==0)then
    txt='Planned reactions: '//trim(integer_text(planned_wells(tp)))//' / 384   ('//trim(integer_text(planned_readings(tp)))// &
     ' / '//trim(integer_text(tm))//' optical readings). Click a value and type.'
    if(planned_wells(tp)>tp%plate)then
     call label('Needs '//trim(integer_text((planned_wells(tp)+tp%plate-1)/tp%plate))//' plates of '// &
      trim(integer_text(tp%plate))//' wells - on a real instrument each plate is its own run. Demonstration limit 384 reactions.', &
      margin,action_y-38*sz,rgba(255,200,120,255),max(1,sz-1))
    end if
    if(index(tmessage,'Value or profile invalid')==1.or.index(tmessage,'Demonstration limit')==1.or. &
       index(tmessage,'Edit cancelled')==1)txt=tmessage
    call label(trim(txt),margin,action_y-20*sz,cyan,sz)
   end if
   call button(1002,0,'Start virtual runs',margin+0*action_w,action_y,action_w-8,action_h,.not.active,sz)
   call button(1003,0,'Save JSON profile',margin+1*action_w,action_y,action_w-8,action_h,.true.,sz)
   call button(1004,0,'Load files / profile',margin+2*action_w,action_y,action_w-8,action_h,.not.active,sz)
   call button(1450,0,'Reaction calculator',margin+3*action_w,action_y,action_w-8,action_h,.true.,sz)
   call button(1005,0,'Quality review',margin+4*action_w,action_y,action_w-8,action_h,hn>0,sz)
  else if(page==102)then
   call button(1017,0,'Previous run',60,165,160,36,chosen>1)
   call button(1018,0,'Next run',235,165,160,36,chosen<hn)
   call label('Run '//trim(integer_text(chosen))//' / '//trim(integer_text(hn)),425,174,cyan,1)
   if(chosen>0)then
    call label(trim(hist(chosen)%source),60,225,purple,1)
    txt='VIRTUAL';if(hist(chosen)%virtual==0)txt='IMPORTED - source identity retained'
    call label(trim(txt)//' | '//trim(hist(chosen)%format),60,255,cyan,1)
    review_sample=max(1,min(max(1,hist(chosen)%ns),review_sample))
    call label('Sample: '//trim(hist(chosen)%samples(review_sample)),60,305,orange,2)
    call assess_sample(hist(chosen),review_sample,st,d,f,study)
    call label(trim(review_text(st)),60,350,orange,1)
    if(hist(chosen)%virtual==0.and.hist(chosen)%complete==0.and.hist(chosen)%format=='rdml')then
     call source_cq_rows(hist(chosen),review_sample)
    else
    call label('Mean of '//trim(integer_text(hist(chosen)%p%extracts))//' extraction(s) x '// &
     trim(integer_text(hist(chosen)%p%reps))//' PCR replicate(s)   |   sample '// &
     trim(integer_text(review_sample))//' of '//trim(integer_text(max(1,hist(chosen)%ns))),60,372,cyan,1)
    call label('Assay  /  filter  /  tube',60,405,purple,1)
    call label('Mean Cq',480,405,purple,1)
    call label('SD',610,405,purple,1)
    call label('Detected / recorded',760,405,purple,1)
    do g=1,hist(chosen)%p%nref+1
     call group_stats(hist(chosen),review_sample,g,avg,sdv,n,total)
     call label(trim(hist(chosen)%p%genes(g))//'   '//trim(hist(chosen)%p%channels(g))//'   W'//trim(integer_text(hist(chosen)%p%tube(g))),60,435+(g-1)*24,ink,1)
     txt="--";if(n>0)txt=real_text(avg,3)
     call label(trim(txt),480,435+(g-1)*24,ink,1)
     txt="--";if(n>1)txt=real_text(sdv,3)
     call label(trim(txt),610,435+(g-1)*24,ink,1)
     call label(trim(integer_text(n))//' / '//trim(integer_text(total)),760,435+(g-1)*24,ink,1)
    end do
    if(st==1)then
     txt='Relative fold vs sample 1'
     if(hist(chosen)%p%mode==2)txt='Target/reference relative index'
     if(hist(chosen)%p%mode==2.and.hist(chosen)%p%copyfactor>0)txt='Calibrated copy index (research)'
     call label('DeltaCq '//trim(real_text(d,4))//' | '//trim(txt)//': '//trim(index_display(f)),60,height-180,cyan,1)
    end if
    if(study%available)then
     txt='2^-(DeltaCq-4.75) = '//trim(real_text(2d0**(-(study%delta_ct-lit_dct_cutoff)),4))
     call label(trim(txt)//' vs published IMA203 assay cut-off (Wermke 2025). Literature comparison only; not PRAME status.',60,height-208,purple,1)
    else if(hist(chosen)%p%mode==1.and.upper(hist(chosen)%p%genes(1))=='PRAME'.and.study%affected_assay/='')then
     call label('Wermke comparison unavailable. Check assay '//trim(study%affected_assay),60,height-208,purple,1)
    end if
    if(hist(chosen)%p%mode==2.and.st>0)then
     call vector_copies_ug(hist(chosen),review_sample,f,vok)
     if(vok.and.f>0)then
      txt='Vector copies / ug gDNA (assumed/user curve): '//trim(real_text(f,1))
      if(f<lit_lod_ug)txt=trim(txt)//' | below 40 copies/ug, the LOD reported for the IMA203 assay'
     else
      txt='Vector target not detected in this sample'
     end if
     call label(trim(txt),60,height-208,purple,1)
     call label('Illustrative calibration defaults must be replaced with assay-specific standards; study LOD is not app validation.',60,height-235,orange,1)
    end if
    end if
   end if
   call button(1015,0,'Previous sample',60,height-135,200,36,review_sample>1)
   call button(1016,0,'Next sample',275,height-135,190,36,chosen>0)
   call button(1008,0,'Edit mapping / profile',480,height-135,245,36,.not.active)
   call button(1019,0,'Apply mapping / confirm complete',745,height-135,360,36,chosen>0.and..not.active)
   call button(1007,0,'View curves',60,height-75,190,40,chosen>0)
   call button(1006,0,'Export RDMLt',270,height-75,210,40,chosen>0)
   call button(1021,0,'Export all runs (ZIP)',500,height-75,250,40,hn>0.and..not.active)
   call button(1110,1,'Research QC',1020,height-75,200,40,chosen>0)
   call button(1037,0,'Plate map',width-215,165,155,36,.true.)
   call button(1004,0,'Import another file',770,height-75,230,40,.not.active)
  else if(page==103)then
   if(active)then
    txt='Acquisition '//trim(integer_text(tr%ncy))//' / '//trim(integer_text(tr%p%cycles))
    call chart_legend(tr)
   else if(chosen>0)then
    txt='Recorded cycles '//trim(integer_text(hist(chosen)%ncy))
    call chart_legend(hist(chosen))
   end if
   if(active)then
    call label(trim(txt)//' | individual PCR reactions | sample '//trim(sample_label(tr)),60,148,purple,1)
   else if(chosen>0)then
    call label(trim(txt)//' | individual PCR reactions | sample '//trim(sample_label(hist(chosen))),60,148,purple,1)
   else
    call label(trim(txt),60,155,purple,1)
   end if
   call label('Amplification | raw fluorescence (source units)',130,200,purple,1)
   call label('PCR cycle',width/2-30,height-175,ink,1)
   if(active)then
    call label('VIRTUAL / SYNTHETIC',width-300,155,cyan,1)
   else if(chosen>0)then
    if(hist(chosen)%virtual==1)call label('VIRTUAL / SYNTHETIC',width-300,155,cyan,1)
    if(hist(chosen)%virtual==0)call label('IMPORTED',width-300,155,cyan,1)
   end if
   ! r7: gene filter, sample stepping and the hover read-out
   call button(1032,0,'All genes',60,height-172,130,32,.true.)
   call button(1032,1,'Target only',200,height-172,145,32,can_show_genes(1))
   if(can_show_genes(2))then
    call button(1032,2,'References only',355,height-172,185,32,.true.)
   else
    call button(1032,2,'No reference readings',355,height-172,185,32,.false.)
   end if
   txt='One sample';if(all_samples)txt='All samples'
   call button(1039,0,trim(txt),550,height-172,150,32,.true.)
   txt='Cq marks on';if(.not.show_cq)txt='Cq marks off'
   call button(1040,0,trim(txt),710,height-172,150,32,.true.)
   if(active)then
    continue
   else if(chosen>0)then
    continue
    call button(1015,0,'Previous sample',870,height-172,185,32,review_sample>1.and..not.all_samples)
    call button(1016,0,'Next sample',1065,height-172,160,32,.not.all_samples)
   end if
   call button(1020,0,'Stop and file run',60,height-120,240,42,active)
   call button(1005,0,'Quality review',325,height-120,220,42,hn>0)
   call button(1008,0,'Configuration',570,height-120,220,42,.not.active)
  else if(page==117)then
   call draw_protocol_page()
  else if(page==116)then
   call draw_fault_page()
  else if(page==110)then
   call draw_plate_page()
  else if(page==109)then
   call label('Patient / sample codes',60,175,orange,2)
   call label('Pseudonymised codes only - letters, digits, _ - . and up to 24 characters. Never enter patient names or other identifying data.',60,225,purple,1)
   call label('Empty slots use the displayed default code when the next run starts.',60,255,cyan,1)
   do i=1,min(12,tp%samples)
    x=60+mod(i-1,3)*390;y=300+((i-1)/3)*70
    call label('Sample '//trim(integer_text(i)),x,y,purple,1)
    txt=trim(tp%scodes(i));if(len_trim(txt)==0)txt=trim(effective_code(tp,i))//'  (default)'
    if(therapy_edit==300+i)txt=trim(edit_buffer)//'_'
    call button(1010,300+i,trim(txt),x+120,y-8,250,36,.not.active)
   end do
   if(therapy_edit>300)call label('Editing patient code: '//trim(edit_buffer)//'_  | Enter applies, Escape cancels',60,height-110,cyan,1)
   call button(1033,0,'Clear all codes',60,height-65,230,42,.not.active)
   call button(1008,0,'Back to configuration',300,height-65,280,42,.true.)
  end if
  if(page/=101.and.page/=107.and.page/=108.and.page/=111.and.page/=114)call label(trim(tmessage),60,height-25,purple,1)
 end subroutine
 subroutine native_platform_state(heap,js,ram,mic,sound,voice,pack) bind(c)
  real(c_double),value::heap,js,ram
  integer(c_int),value::mic,sound,voice,pack
  wasm_heap_mb=heap;browser_heap_mb=js;device_ram_gb=ram
  platform_mic=mic;platform_sound=sound;platform_voice=voice;platform_pack=pack;dirty=.true.
 end subroutine
 subroutine catrina_logo(x,y,sz)
  ! Reuse the original F90 loading-card logo, including its PDB molecular animation.
  integer,intent(in)::x,y,sz
  integer::i
  real(c_double)::cx,cy,a0,hr
  cx=x+sz*.5d0;cy=y+sz*.5d0;hr=sz*.47d0
  call molecule_icon(cx,cy,hr*.79d0,logo_ms/1000)
  do i=0,5
   a0=(60*i-90)/57.29577951308232d0
   call aa_line(cx+hr*cos(a0),cy+hr*sin(a0),cx+hr*cos(a0+1.0471975511965976d0),cy+hr*sin(a0+1.0471975511965976d0), &
    cyan,1.5d0,.false.,[0d0,0d0,1d5,1d5])
  end do
 end subroutine
 subroutine draw_header()
  character(len=100)::t
  integer::micw,tx,mx,brand_scale
  call rectangle(0,0,width,112,bg);call rectangle(0,0,width,16,orange)
  call soft_panel(0,16,38,96,19,orange)
  tx=430;mx=650;brand_scale=3
  if(width<1280)then
   tx=300;mx=500;brand_scale=2
  end if
  call catrina_logo(65,30,58)
  if(width<1280)brand_scale=1
  call label('MISSY CATRINA',135,28,orange,brand_scale);call label('P R A M E  T C R - T',135,77,purple,1)
  call rectangle(tx,30,50,10,purple);call rectangle(tx+60,30,60,10,orange);call rectangle(tx+140,30,20,10,cyan)
  t='Wasm heap: n/a';if(wasm_heap_mb>=0)t='Wasm heap '//trim(real_text(wasm_heap_mb,0))//' MB'
  if(browser_heap_mb>=0)t=trim(t)//' | JS '//trim(real_text(browser_heap_mb,0))//' MB'
  call label(trim(t),tx,45,cyan,1)
  t='Device RAM estimate: unknown';if(device_ram_gb>0)t='Device RAM estimate '//trim(real_text(device_ram_gb,0))//' GB'
  call label(trim(t),tx,65,purple,1)
  call label('Filed runs '//trim(integer_text(hn))//' / 8 | local workspace',tx,85,orange,1)
  micw=min(240,max(140,width-1120))
  t='Voice commands: off';if(platform_mic==1)t='Voice commands: listening'
  call button(1400,0,trim(t),mx,30,micw,42,.true.)
  ! r16: English recognition is whatever the browser already has; there is no pack to install
  if(platform_mic==1)then
   call label('Listening / Esc stops speech',mx+8,84,cyan,1)
  else
   call label('English / offline commands',mx+8,84,purple,1)
  end if
  t='Sounds: on';if(platform_sound==0)t='Sounds: off'
  call button(1401,0,trim(t),width-450,30,110,42,.true.)
  t='Voice: on';if(platform_voice==0)t='Voice: off'
  call button(1402,0,trim(t),width-332,30,110,42,.true.)
  call button(1,0,'Home / Go back',width-200,30,170,42,.true.)
  call rectangle(48,108,width-280,4,purple)
 end subroutine
 subroutine startup_step(k)
  integer,intent(in)::k
  logical::ok,lok
  integer::role_,si_,rep_,gene_,well_,j
  type(therapy_profile)::p0
  type(therapy_run),save::r0
  ok=.true.;p0=therapy_profile()
  select case(k)
  case(1);ok=allocated(pixels)
  case(2);ok=font_count>=1500.and.font_height>0
  case(3);ok=size(buttons,2)>=200
  case(4);ok=np==3
  case(5);ok=len_trim(heritage_name(101,1))>0
  case(6)
   call layout_entry(p0,planned_wells(p0),role_,si_,rep_,gene_,well_,lok);ok=lok.and.well_>0
  case(7);ok=tc>=p0%cycles.and.tm>=planned_wells(p0)
  case(8)
   r0%p=p0;r0%nm=1;r0%ncy=45;r0%npnt(1)=45
   do j=1,45
    r0%x(j,1)=j;r0%y(j,1)=50
    if(j==25)r0%y(j,1)=200
    if(j>25)r0%y(j,1)=400
   end do
   call calculate_cq(r0);ok=abs(r0%cq(1)-25d0)<1d-9
  case(9);ok=all(p0%controls>0)
  case(10);ok=p0%minrep<=p0%reps
  case(11);ok=all(len_trim(p0%genes(1:4))>0)
  case(12);ok=len_trim(qc_policy_id)>0
  case(13);ok=size(qw_eff)>=tm
  case(14);call ensure_work();ok=allocated(work)
  case(15);ok=profile_ok(p0)
  case(16);ok=crc_text('123456789',9)==3421780262_c_int64_t
  case(17);ok=bib_count>100
  case(18);ok=st_count==4.and.st_n==4511
  case(19);call mv_prepare();ok=mv_rg>0
  case(20);if(.not.ready)call md_reset(2)
   ok=ready.and.len(seq)==60
  case(21);ok=mesh_n>0
  case(22);ok=vessel_n>0.and.lnode_n>0
  case(23);ok=cell_tri_n>0
  case(24);ok=size(sample_show,1)==388
  case(25);ok=hn==0
  end select
  if(.not.ok.and.startup_failed==0)startup_failed=k
 end subroutine
 subroutine native_startup_state(a) bind(c)
  integer(c_int),intent(out)::a(4)
  a=[page,min(startup_count,startup_next-1),startup_failed,merge(1,0,startup_next>startup_count.and.startup_failed==0)]
 end subroutine
 subroutine draw_intro()
  call rectangle(0,0,width,height,bg);nb=0
  call rectangle(0,0,width,16,orange);call rectangle(0,16,30,height-16,purple)
  call catrina_logo(65,28,72)
  call label('MISSY CATRINA / FORTRAN',155,40,orange,3)
  call label('Live 4K molecular illustration / PRAME research and teaching',65,100,cyan,1)
  vx=100;vy=170;vw=width-200;vh=height-300;scene_px=0;scene_py=0
  call set_view_zoom(.85d0);call md_draw()
  call label(trim(startup_names(min(startup_next,startup_count))),65,height-126,cyan,2)
  call rectangle(65,height-82,width-480,12,panel)
  call rectangle(65,height-82,(width-480)*(startup_next-1)/startup_count,12,orange)
  call label(trim(integer_text(startup_next-1))//' / '//trim(integer_text(startup_count))//' components checked',65,height-55,purple,1)
  call button(1300,0,'Skip animation',width-360,height-110,300,48,.true.)
 end subroutine
! Original MISSY R2 F90 startup renderer; state adapter only, no replacement graphic.
 subroutine ring_segment(cx,cy,r0,r1,a0,a1,color,alpha)
  ! Filled annulus sector with anti-aliased edges, drawn at device resolution.
  real(c_double),intent(in)::cx,cy,r0,r1,a0,a1,alpha
  integer(c_int32_t),intent(in)::color
  integer::i,j,k
  real(c_double)::px,py,r,ang,cov,ex,dr,mid,half,bx0,bx1,by0,by1,t
  mid=(a0+a1)/2;half=(a1-a0)/2
  ! Bounding box of this sector only (sampled along both arcs), so each segment scans its own area.
  bx0=huge(1d0);bx1=-huge(1d0);by0=huge(1d0);by1=-huge(1d0)
  do k=0,32
   t=(a0-2+(a1-a0+4)*k/32d0)/57.29577951308232d0
   bx0=min(bx0,cx+r0*cos(t),cx+r1*cos(t));bx1=max(bx1,cx+r0*cos(t),cx+r1*cos(t))
   by0=min(by0,cy+r0*sin(t),cy+r1*sin(t));by1=max(by1,cy+r0*sin(t),cy+r1*sin(t))
  end do
  do j=floor((by0-1)*render_scale),ceiling((by1+1)*render_scale)
   do i=floor((bx0-1)*render_scale),ceiling((bx1+1)*render_scale)
    px=(i+.5d0)/render_scale-cx;py=(j+.5d0)/render_scale-cy;r=sqrt(px*px+py*py)
    if(r<r0-1.or.r>r1+1)cycle
    ang=atan2(py,px)*57.29577951308232d0-mid
    ang=modulo(ang+180,360d0)-180
    if(abs(ang)>half+2)cycle
    dr=min(r-r0,r1-r)*render_scale
    ex=(half-abs(ang))/57.29577951308232d0*r*render_scale
    cov=max(0d0,min(1d0,dr+.5d0))*max(0d0,min(1d0,ex+.5d0))
    if(cov>0)call pixel_raw(i,j,color,cov*alpha)
   end do
  end do
 end subroutine
 subroutine centred(s,cx,y,color,scale)
  character(len=*),intent(in)::s
  integer,intent(in)::cx,y,scale
  integer(c_int32_t),intent(in)::color
  call label(s,cx-text_px(s,scale)/2,y,color,scale)
 end subroutine
 integer function text_px(s,scale) result(w)
  ! Width in logical pixels of UTF-8 text at the label scale.
  character(len=*),intent(in)::s
  integer,intent(in)::scale
  integer::i,code,step,adv
  adv=0;i=1
  do while(i<=len_trim(s))
   call utf8_code(s,i,code,step);adv=adv+glyph_advance(glyph(code))*scale*render_scale/2;i=i+step
  end do
  w=adv/render_scale
 end function
 function boot_line(k) result(s)
  integer,intent(in)::k
  character(len=200)::s
  character(len=8)::tag
  tag='[LOADED]';if(k>20)tag='[READY] '
  if(startup_failed==k)tag='[FAILED]'
  s=trim(tag)//' '//d2(k)//'/'//d2(startup_count)//' '//char(194)//char(183)//' '//trim(startup_names(k))//' '//char(194)//char(183)//' '// &
   trim(real_text(startup_times(k),1))//' ms elapsed (+'//trim(real_text(startup_times(k)-startup_times(k-1),1))//' ms)'
 contains
  function d2(i) result(t)
   integer,intent(in)::i
   character(len=2)::t
   t=achar(48+i/10)//achar(48+mod(i,10))
  end function
 end function
 subroutine draw_startup()
  integer::x0,y0,ww,wh,k,stages,i,first,lines,lx,ly,lw,cx,cy,done,xr,wr,lg,stg
  integer::nl,j
  integer,parameter::startup_last(5)=[3,10,14,20,25]
  logical::booted
  real(c_double)::boot_anim,boot_ms,boot_done_ms,host_ms,host_mb,pre_done_ms
  character(len=200)::rows(0:startup_count+1)
  real(c_double)::sc,a0
  integer(c_int32_t)::seg(5),edge
  character(len=200)::txt
  nb=0
  call rectangle(0,0,width,height,bg)
  booted=startup_next>startup_count.and.startup_failed==0
  boot_anim=logo_ms;boot_ms=startup_ms;boot_done_ms=startup_ms;host_ms=-1;host_mb=wasm_heap_mb;pre_done_ms=0
  seg=[rgba(245,155,72,255),rgba(217,137,92,255),rgba(214,162,211,255),rgba(171,127,192,255),rgba(224,165,96,255)]
  ww=min(width-60,1180);wh=height-40;x0=(width-ww)/2;y0=20
  call soft_panel(x0,y0,ww,wh,28,rgba(101,71,86,255));call soft_panel(x0+2,y0+2,ww-4,wh-4,26,rgba(5,5,7,255))
  call soft_panel(x0,y0,ww,64,28,rgba(240,160,94,255));call rectangle(x0,y0+32,ww,32,rgba(240,160,94,255))
  call rectangle(x0,y0+64,ww,8,rgba(5,5,7,255));call rectangle(x0,y0+40,24,wh-80,rgba(197,155,207,255))
  call label('MISSY CATRINA / SYSTEM INITIALIZATION',x0+44,y0+22,rgba(21,13,18,255),1)
  done=0
  do k=1,startup_count
   if(startup_times(k)>0.or.(booted.and.startup_failed==0))done=done+1
  end do
  if(startup_failed>0)done=startup_failed-1
  stages=0
  do stg=1,5
   if(done>=startup_last(stg))stages=stages+1
  end do
  ! ring of five startup stages (geometry of the MISSY R2 startup dial)
  sc=1.08d0;cx=x0+200;cy=y0+215
  do k=1,5
   a0=-86+72d0*(k-1)
   if(k<=stages)then
    call ring_segment(real(cx,c_double),real(cy,c_double),79*sc,108*sc,a0,a0+64,seg(k),1d0)
   else
    call ring_segment(real(cx,c_double),real(cy,c_double),79*sc,108*sc,a0,a0+64,seg(k),.25d0)
   end if
   call centred('0'//achar(48+k),cx+nint(93.5d0*sc*cos((a0+32)/57.29577951308232d0)), &
    cy+nint(93.5d0*sc*sin((a0+32)/57.29577951308232d0))-9,rgba(9,9,9,255),1)
  end do
  call ring_segment(real(cx,c_double),real(cy,c_double),64*sc-.6d0,64*sc+.6d0,-180d0,180d0,rgba(104,76,112,255),1d0)
  call centred('S T A R T U P',cx,cy-34,rgba(211,160,215,255),1)
  call centred(achar(48+stages)//' / 5',cx,cy-4,rgba(245,163,85,255),2)
  ! instrument card: the MISSY logo is the entry control
  xr=x0+400;wr=ww-440;lx=xr+(wr-320)/2;ly=y0+96
  edge=rgba(103,209,216,255);if(booted.and.startup_failed==0)edge=rgba(240,160,94,255)
  if(booted.and.startup_failed==0)call button(1301,0,'',lx,ly,320,112,.true.)
  call soft_panel(lx,ly,320,112,16,edge);call soft_panel(lx+3,ly+3,314,106,14,rgba(249,251,252,255))
  call molecule_icon(lx+58d0,ly+56d0,30d0,boot_anim/1000)
  do i=0,5
   a0=(60*i-90)/57.29577951308232d0
   call aa_line(lx+58+38*cos(a0),ly+56+38*sin(a0),lx+58+38*cos(a0+1.0471975511965976d0),ly+56+38*sin(a0+1.0471975511965976d0), &
    rgba(23,50,77,255),2.5d0,.false.,[0d0,0d0,1d5,1d5])
  end do
  call label('M I S S Y',lx+112,ly+16,rgba(23,50,77,255),2)
  call label('CATRINA / FORTRAN',lx+114,ly+58,rgba(31,138,138,255),1)
  call label('NOT VALIDATED',lx+114,ly+84,rgba(23,50,77,255),1)
  if(startup_failed>0)then
   txt='Startup stopped: '//trim(startup_names(startup_failed))//' failed. Reload the page.'
  else if(booted)then
   txt='Ready '//char(226)//char(128)//char(148)//' click the MISSY logo or press Enter to enter.'
  else
   txt='Loading the Fortran edition '//char(194)//char(183)//' component '//trim(integer_text(min(startup_count,done+1)))//' of '// &
    trim(integer_text(startup_count))
  end if
  call label(txt,xr,y0+232,ink,1)
  call rectangle(xr,y0+268,wr,6,rgba(42,31,49,255))
  lg=nint(wr*real(done,c_double)/startup_count)
  do i=0,lg-1
   call rectangle(xr+i,y0+268,1,6,rgba(240-nint(39d0*i/max(1,wr)),160-nint(6d0*i/max(1,wr)),94+nint(113d0*i/max(1,wr)),255))
  end do
  call label('Embedded Fortran components: display, numerical models, scenario catalogue, records and export, interface.', &
   xr,y0+296,purple,1)
  if(host_ms>=0)call label('WebAssembly module compiled and instantiated by the browser in '//trim(real_text(host_ms,1))//' ms.',xr,y0+326,purple,1)
  ! boot log
  ! Boot log starts below the dial and the status block, whichever is lower (no overlap at any size).
  lx=x0+50;lw=ww-90;ly=max(y0+410,cy+nint(108*sc)+78)
  call label('B O O T   L O G   /   E M B E D D E D   C O M P O N E N T S',lx,ly-46,rgba(199,154,199,255),1)
  call label('Component loading '//char(226)//char(128)//char(148)//' known-answer checks (CRC-32 and Cq). '// &
   'Times: elapsed startup (+ since previous component).',lx,ly-22,rgba(214,190,226,255),1)
  lines=max(6,(wh-(ly-y0)-150)/22)
  call soft_panel(lx,ly,lw,lines*22+20,12,rgba(104,76,112,255));call soft_panel(lx+2,ly+2,lw-4,lines*22+16,10,rgba(11,9,15,255))
   nl=0
   if(host_ms>=0)then
    rows(nl)='[LOADED] 00/'//trim(integer_text(startup_count))//' '//char(194)//char(183)//' WebAssembly module (browser) '// &
     char(194)//char(183)//' '//trim(real_text(host_ms,1))//' ms';nl=nl+1
   end if
   if(pre_done_ms>0)then
    rows(nl)='[LOADED] '//char(194)//char(183)//' Preloaded during the start animation: theatre caches, normal reference run '// &
     '(full model, 45 cycles) '//char(194)//char(183)//' '//trim(real_text(pre_done_ms,0))//' ms';nl=nl+1
   end if
   do k=1,startup_count
    if(startup_times(k)<=0.and.startup_failed/=k)cycle
    rows(nl)=boot_line(k);nl=nl+1
   end do
   if(booted.and.startup_failed==0)then
    rows(nl)='[READY] Initialization complete. No experiment files read and no virtual runs filed during startup.';nl=nl+1
   end if
   first=max(0,nl-lines)
   do j=first,nl-1
    if(index(rows(j),'[FAILED]')==1)then
     call label(rows(j),lx+16,ly+10+(j-first)*22,orange,1)
    else
     call label(rows(j),lx+16,ly+10+(j-first)*22,rgba(214,190,226,255),1)
    end if
   end do
  ly=ly+lines*22+34
  do i=0,6
   call rectangle(lx+i*(lw/7)+3,ly,lw/7-6,5,cal(i+1))
  end do
  call label('Version: native Fortran edition '//char(194)//char(183)//' PRAME research edition',lx,ly+22,rgba(212,176,224,255),1)
  txt=trim(integer_text(done))//' of '//trim(integer_text(startup_count))//' Fortran components loaded '//char(194)//char(183)//' '// &
   trim(real_text(merge(boot_done_ms,boot_ms,booted),0))//' ms'
  if(host_mb>0)txt=trim(txt)//' '//char(194)//char(183)//' '//trim(integer_text(nint(host_mb)))//' MB WebAssembly memory'
  call label(txt,lx+lw-text_px(txt,1),ly+22,rgba(200,172,216,255),1)
 contains
  integer(c_int32_t) function cal(i)
   integer,intent(in)::i
   integer(c_int32_t),parameter::sw(7)=[int(z'FFDFD6CB',c_int32_t),int(z'FF4CC6D0',c_int32_t),int(z'FFCEC948',c_int32_t), &
    int(z'FF79B653',c_int32_t),int(z'FFBA6BB6',c_int32_t),int(z'FF6E6ED5',c_int32_t),int(z'FFC67D62',c_int32_t)]
   cal=sw(i)
  end function
 end subroutine
 subroutine draw_loading_memory()
  ! Original F90 start-up memory-badge geometry; use actual browser-provided measurements.
  character(len=120)::l(2)
  integer::i,bw,bx,by
  l(1)='Memory app heap: not reported'
  if(wasm_heap_mb>=0)l(1)='Memory app heap '//trim(real_text(wasm_heap_mb,0))//' MB'
  if(browser_heap_mb>=0)l(1)=trim(l(1))//'  JS heap '//trim(real_text(browser_heap_mb,0))//' MB'
  l(2)='Device RAM (browser estimate): not reported'
  if(device_ram_gb>0)l(2)='Device RAM (browser estimate) '//trim(real_text(device_ram_gb,0))//' GB'
  bw=0
  do i=1,2
   bw=max(bw,text_px(trim(l(i)),1))
  end do
  bx=width-bw-34;by=height-56
  call soft_panel(bx,by-6,bw+24,54,8,rgba(24,16,30,235));bx=bx+12
  call label(trim(l(1)),bx,by,cyan,1);call label(trim(l(2)),bx,by+20,ink,1)
 end subroutine
 function native_reference_url() result(p) bind(c)
  type(c_ptr)::p
  p=c_loc(reference_url_buffer(1))
 end function
 integer(c_int) function native_reference_url_size() result(n) bind(c)
  n=reference_url_length
 end function
 subroutine draw_references()
  integer::idx(bib_count),n,i,j,y,chars,lastpos,pos,prev_,line_count
  character(len=2048)::t
  character(len=90)::title
  n=0
  do i=1,bib_count
   n=n+1;idx(n)=i
  end do
  title='Bibliography'
  ! the page title sits where every other page puts it; at y=132 it landed on the banner line
  call label('References',60,166,orange,2)
  call label(trim(title)//' | '//trim(integer_text(n))//' entries',60,208,purple,1)
  chars=max(90,(width-180)/7);y=247;reference_last=reference_cursor-1
  do j=reference_cursor,n
   i=idx(j);t='['//trim(integer_text(i))//'] '//trim(bib_text(i));pos=1;line_count=0
   do while(pos<=len_trim(t))
    lastpos=min(len_trim(t),pos+chars-1);prev_=lastpos
    if(lastpos<len_trim(t))then
     do while(lastpos>pos.and.t(lastpos:lastpos)/=' ')
      lastpos=lastpos-1
     end do
     if(lastpos==pos)lastpos=prev_
    end if
    line_count=line_count+1;pos=lastpos+1
   end do
   if(y+line_count*24>height-110.and.reference_last>=reference_cursor)exit
   if(nb<200)then
    nb=nb+1;buttons(:,nb)=[1420,i,60,y,width-120,line_count*24+8,merge(1,0,len_trim(bib_url(i))>0)]
   end if
   pos=1
   do while(pos<=len_trim(t))
    lastpos=min(len_trim(t),pos+chars-1);prev_=lastpos
    if(lastpos<len_trim(t))then
     do while(lastpos>pos.and.t(lastpos:lastpos)/=' ')
      lastpos=lastpos-1
     end do
     if(lastpos==pos)lastpos=prev_
    end if
    call label(t(pos:lastpos),60,y,ink,1);y=y+24;pos=lastpos+1
   end do
   y=y+12;reference_last=j
  end do
  call button(1421,-1,'Previous',60,height-70,140,38,reference_page>1)
  call button(1421,1,'Next',215,height-70,140,38,reference_last<n)
  call button(1423,0,'Download Harvard list',380,height-70,270,38,.true.)
  call label('Page '//trim(integer_text(reference_page))//' | local bibliography also includes BibTeX and source-use notes.',680,height-60,purple,1)
 end subroutine
 subroutine native_animation_state(a,b) bind(c)
  integer(c_int),intent(out)::a(8)
  real(c_double),intent(out)::b(8)
  a=[page,mv_si,mv_show,mv_col,mv_np,recognition,merge(1,0,scene_labels_on),merge(1,0,scene_play)]
  b=[scene_yaw,scene_pitch,scene_zoom,scene_pan_x,scene_pan_y,mv_cut,mv_clip,mv_dist]
 end subroutine
 subroutine native_molecule_pickpoint(ordinal,a) bind(c)
  integer(c_int),value::ordinal
  real(c_double),intent(out)::a(3)
  integer::i,n
  a=0;n=0;if(.not.allocated(mv_sz))return
  do i=st_first(mv_si),st_last(mv_si)
   if(mv_sz(i)<=0.or.mv_sx(i)<20.or.mv_sx(i)>width-350.or.mv_sy(i)<150.or.mv_sy(i)>height-80)cycle
   n=n+1
   if(n==ordinal)then
    a=[mv_sx(i),mv_sy(i),real(i,c_double)];return
   end if
  end do
 end subroutine
 logical function scene_on_page() result(ok)
  ok=page==107.and.(lesson_molecule.or.story_chapter<4.or.story_chapter>8)
 end function
 subroutine draw_scene_controls()
  character(len=30)::t
  t='Pause animation';if(.not.scene_play)t='Play animation'
  call button(1180,0,trim(t),350,165,140,28,.true.)
  call button(1181,0,'Reset view',498,165,100,28,.true.)
  call button(1182,-1,'Rotate <',606,165,90,28,.true.)
  call button(1182,1,'Rotate >',704,165,90,28,.true.)
  call button(1183,1,'Zoom +',802,165,85,28,.true.)
  call button(1183,-1,'Zoom -',895,165,85,28,.true.)
  call button(1187,0,'Step',988,165,80,28,.not.scene_play)
  call button(1184,1,'Pan <',350,201,64,28,.true.)
  call button(1184,2,'Pan >',422,201,64,28,.true.)
  call button(1184,3,'Pan up',494,201,68,28,.true.)
  call button(1184,4,'Pan dn',570,201,68,28,.true.)
  t='Labels on';if(.not.scene_labels_on)t='Labels off'
  call button(1185,0,trim(t),646,201,100,28,.true.)
  if(story_stage==5)then
   if(width<1250)then
    call button(1220,0,'R2 molecule controls',754,236,204,28,.true.)
   else
    call button(1220,0,'R2 molecule controls',754,201,204,28,.true.)
   end if
  else if(story_stage==3.or.story_stage==4)then
   call button(1186,1,'Matched HLA',754,201,105,28,.true.)
   call button(1186,2,'No peptide',867,201,100,28,.true.)
   call button(1186,3,'HLA mismatch',975,201,105,28,.true.)
  end if
 end subroutine
 subroutine draw_molecule_page()
  integer::x0,yy
  call rectangle(0,0,width,height,bg);nb=0
  call label('PDB MOLECULE CONTROLS / MISSY R2 F90',20,124,orange,2)
  x0=20;yy=164
  call tool(80,'< Structure',100);call tool(81,'Structure >',100)
  call tool(82,trim(mv_show_name()),155);call tool(83,trim(mv_col_name()),180)
  call tool(84,'Cut-off -',90);call tool(85,'Cut-off +',90)
  call tool(86,'Zoom +',80);call tool(87,'Zoom -',80)
  call tool(100,'Slice -',80);call tool(101,'Slice +',80)
  if(mv_spin)then
   call tool(88,'Spin on',90)
  else
   call tool(88,'Spin off',90)
  end if
  call tool(89,'Reset',70);call tool(91,'Clear picks',110);call tool(1221,'Back to animation',170)
  call mv_draw(20d0,real(yy+58,c_double),real(width-40,c_double),real(height-yy-105,c_double))
  call label('Reference structures, not PRAME-specific assay structures. 8UCU is a frog polymerase alpha proxy, not Taq or reverse transcriptase.',20,height-30,purple,1)
 contains
  subroutine tool(id,text,bw)
   integer,intent(in)::id,bw
   character(len=*),intent(in)::text
   if(x0+bw>width-20)then
    x0=20;yy=yy+48
   end if
   call button(id,0,text,x0,yy,bw,40,.true.);x0=x0+bw+8
  end subroutine
 end subroutine
 logical function graph_on_page() result(ok)
  ok=page==103.or.(page==107.and..not.lesson_molecule.and.story_chapter>=4.and.story_chapter<=8).or.(page==108.and.qc_tab==2)
 end function
 logical function graph_contains(x,y) result(ok)
  real(c_double),intent(in)::x,y
  ok=x>=graph_box(1).and.x<=graph_box(3).and.y>=graph_box(2).and.y<=graph_box(4)
 end function
 ! Snapshot of the observation markers drawn by the last native render.
 integer(c_int) function native_plot_count() bind(c)
  native_plot_count=0
  if(page==export_page)native_plot_count=export_count
 end function
 subroutine native_plot_row(i,values,ids) bind(c)
  integer(c_int),value::i
  real(c_double),intent(out)::values(2)
  integer(c_int),intent(out)::ids(6)
  integer::w
  ids=0;values=0
  if(i<1.or.i>native_plot_count())return
  w=export_reaction(i);values=export_xy(:,i)
  ids=[export_run,export_virtual,export_mode,w,export_ext(w),export_rep(w)]
 end subroutine
 subroutine native_plot_labels(w,bytes) bind(c)
  integer(c_int),value::w
  integer(c_int8_t),intent(out)::bytes(128)
  integer::i
  bytes=0
  if(w<1.or.w>tm.or.native_plot_count()==0)return
  if(.not.any(export_reaction(1:export_count)==w))return
  do i=1,len_trim(export_sample(w))
   bytes(i)=int(iachar(export_sample(w)(i:i)),c_int8_t)
  end do
  do i=1,len_trim(export_target(w))
   bytes(64+i)=int(iachar(export_target(w)(i:i)),c_int8_t)
  end do
 end subroutine
 subroutine graph_clamp()
  integer::c
  c=graph_context
  graph_panx(c)=max(0d0,min(1-1/graph_zoomx(c),graph_panx(c)))
  graph_pany(c)=max(0d0,min(1-1/graph_zoomy(c),graph_pany(c)))
 end subroutine
 subroutine graph_scale(direction,x,y)
  integer,intent(in)::direction
  real(c_double),intent(in)::x,y
  real(c_double)::u,v,a,b,f
  integer::c
  c=graph_context;f=1.3d0;if(direction<0)f=1/f
  u=max(0d0,min(1d0,(x-graph_box(1))/max(1d0,graph_box(3)-graph_box(1))))
  v=max(0d0,min(1d0,1-(y-graph_box(2))/max(1d0,graph_box(4)-graph_box(2))))
  a=graph_panx(c)+u/graph_zoomx(c);b=graph_pany(c)+v/graph_zoomy(c)
  graph_zoomx(c)=max(1d0,min(32d0,graph_zoomx(c)*f));graph_zoomy(c)=max(1d0,min(32d0,graph_zoomy(c)*f))
  graph_panx(c)=a-u/graph_zoomx(c);graph_pany(c)=b-v/graph_zoomy(c);call graph_clamp()
 end subroutine
 subroutine graph_toolbar(x,y)
  integer,intent(in)::x,y
  call button(1171,1,'Zoom +',x,y,82,24,.true.)
  call button(1171,-1,'Zoom -',x+88,y,82,24,.true.)
  call button(1170,0,'Fit',x+176,y,50,24,.true.)
  call button(1172,1,'<',x+232,y,32,24,.true.)
  call button(1172,2,'>',x+270,y,32,24,.true.)
  call button(1172,3,'Up',x+308,y,40,24,.true.)
  call button(1172,4,'Dn',x+354,y,40,24,.true.)
 end subroutine
 integer function reaction_group(r,w) result(g)
  type(therapy_run),intent(in)::r
  integer,intent(in)::w
  g=r%si(w)
  if(r%role(w)>0)g=384+r%role(w)
  if(g<1.or.g>388)g=388
 end function
 subroutine native_graph_state(a) bind(c)
  integer(c_int),intent(out)::a(6)
  a=[graph_context,graph_run,graph_visible,graph_total,count(.not.sample_show(:,graph_run)),legend_page]
 end subroutine
 subroutine native_graph_limits(a) bind(c)
  real(c_double),intent(out)::a(8)
  a=[graph_limits,graph_zoomx(graph_context),graph_zoomy(graph_context),graph_panx(graph_context),graph_pany(graph_context)]
 end subroutine
 subroutine imported_graph_domain(r,mode,basex,fullx,basey,fully)
  type(therapy_run),intent(in)::r
  integer,intent(in)::mode
  real(c_double),intent(inout)::basex,fullx,basey,fully
  real(c_double)::first,last,low,high,pad
  integer::w,n
  first=huge(first);last=-first;low=huge(low);high=-low
  do w=1,r%nm
   n=min(r%ncy,r%npnt(w))
   if(n==0)cycle
   ! Imported cycle coordinates are strictly increasing. Unused array slots hold no readings.
   first=min(first,r%x(1,w));last=max(last,r%x(n,w))
   if(mode==2)then
    low=min(low,minval(r%y(1:n,w)));high=max(high,maxval(r%y(1:n,w)))
   end if
  end do
  if(last<first)return
  basex=first;fullx=last-first
  if(abs(fullx)<=0d0)then
   basex=first-.5d0;fullx=1d0
  end if
  ! Derived charts have their own baseline-corrected or logarithmic ordinate.
  if(mode/=2)return
  ! Keep a positive display interval even after the supported 32x zoom at large magnitudes.
  if(high-low<=256d0*max(spacing(low),spacing(high)))then
   pad=max(1d-12,abs(low)*.01d0,256d0*spacing(low))
   basey=low-pad;fully=high-low+2d0*pad
  else
   basey=min(0d0,low);fully=(high-basey)*1.05d0
  end if
 end subroutine
 subroutine interactive_graph(r,l,t,pw,ph,mode)
  type(therapy_run),intent(in)::r
  integer,intent(in)::l,t,pw,ph,mode
  integer::w,g,k,key,seen(388),keys(388),nk,i,j,rows,first,last,right,yy,xx,n,step,prevk,si,run
  real(c_double)::basex,fullx,fully,basey,xlo,xhi,ylo,yhi,v,base,px,py,oldx,oldy,oldv,cq,clip(4),a,avg(388)
  integer::nq(388)
  integer(c_int32_t)::col
  character(len=64)::name,target
  character(len=130)::txt
  export_count=0;export_page=page;export_mode=mode;export_run=r%serial;export_virtual=r%virtual
  graph_context=mode;run=max(1,min(9,r%serial));graph_run=run
  if(graph_seen(mode)/=r%serial)then
   graph_seen(mode)=r%serial;graph_zoomx(mode)=1;graph_zoomy(mode)=1;graph_panx(mode)=0;graph_pany(mode)=0;legend_page=0
   all_samples=.true.;gene_show=.true.
  end if
  graph_box=[real(l,c_double),real(t,c_double),real(l+pw,c_double),real(t+ph,c_double)]
  basex=1;fullx=max(1d0,real(r%p%cycles-1,c_double));fully=4200;basey=0
  if(r%virtual==0)then
   call imported_graph_domain(r,mode,basex,fullx,basey,fully)
  else if(mode==2.and.r%ncy>0.and.r%nm>0)then
   fully=max(fully,maxval(r%y(1:r%ncy,1:r%nm))*1.05d0)
  end if
  if(mode==3)then
   fully=5;basey=-1
   do w=1,r%nm
    if(gene_index(r,r%target(w))/=qc_gene)cycle
    n=min(r%ncy,r%npnt(w));if(n<=0)cycle
    a=maxval(r%y(1:n,w))-qw_base(w)
    if(a>.1d0)fully=max(fully,log10(a)+1.1d0)
   end do
  end if
  xlo=basex+graph_panx(mode)*fullx;xhi=xlo+fullx/graph_zoomx(mode)
  ylo=basey+graph_pany(mode)*fully;yhi=ylo+fully/graph_zoomy(mode)
  graph_limits=[xlo,xhi,ylo,yhi]
  if(mode==2)chart_cfg=[real(width,c_double),real(height,c_double),xlo,xhi,ylo,yhi,real(l,c_double),real(t,c_double),real(pw,c_double),real(ph,c_double)]
  clip=graph_box
  call hover_begin(clip(1),clip(2),clip(3),clip(4))
  call rectangle(l,t,pw,ph,rgba(27,18,26,255))
  do j=0,4
   yy=t+ph-nint(ph*j/4d0);a=ylo+(yhi-ylo)*j/4
   call aa_line(real(l,c_double),real(yy,c_double),real(l+pw,c_double),real(yy,c_double),rgba(70,50,66,255),1d0,.false.,clip)
   txt=grouped_readout(real_text(a,0))
   if(mode==3.or.yhi-ylo<10)txt=grouped_readout(real_text(a,2))
   if(mode==2.and.r%virtual==0)then
    ! Match displayed precision to the tick interval, including at maximum zoom.
    step=max(0,-floor(log10((yhi-ylo)/4d0)))
    if(step<=9.and.max(abs(ylo),abs(yhi))<9d18/(10d0**min(step,9)))then
     txt=grouped_readout(real_text(a,step))
    else
     write(txt,'(es15.7)')a;txt=adjustl(txt)
    end if
   else if(max(abs(ylo),abs(yhi))<.01d0.or.max(abs(ylo),abs(yhi))>1d6)then
    write(txt,'(es10.2)')a;txt=adjustl(txt)
   end if
   call label(trim(txt),max(0,l-text_px(trim(txt),1)-8),yy-8,purple,1)
  end do
  step=5;if(xhi-xlo<25)step=2
  if(xhi-xlo<12)step=1
  if(xhi-xlo>70)step=10
  do k=ceiling(xlo),floor(xhi)
   if(k/=1.and.mod(k,step)/=0)cycle
   xx=l+nint((k-xlo)*pw/(xhi-xlo))
   call aa_line(real(xx,c_double),real(t,c_double),real(xx,c_double),real(t+ph,c_double),rgba(70,50,66,255),1d0,.false.,clip)
   call label(trim(integer_text(k)),xx-6,t+ph+8,purple,1)
  end do
  a=r%p%threshold;if(mode==2)a=a+50
  if(mode==3)a=log10(max(.1d0,a))
  if(mode/=2.and.a>=ylo.and.a<=yhi)then
   yy=t+ph-nint((a-ylo)*ph/(yhi-ylo))
   call aa_line(real(l,c_double),real(yy,c_double),real(l+pw,c_double),real(yy,c_double),cyan,1d0,.true.,clip)
   call label('Threshold',l+10,max(t,yy-24),cyan,1)
  end if
  seen=0;avg=0;nq=0;graph_visible=0;graph_total=r%nm
  do w=1,r%nm
   key=reaction_group(r,w);seen(key)=seen(key)+1
   g=gene_index(r,r%target(w));si=r%si(w)
   if(g==1.and.r%cq(w)>0)then
    avg(key)=avg(key)+r%cq(w);nq(key)=nq(key)+1
   end if
   if(.not.sample_show(key,run))cycle
   if(mode==2)then
    if(g>0.and.g<=7)then
     if(.not.gene_show(g))cycle
    end if
    if(.not.all_samples.and.r%role(w)==0.and.si/=review_sample)cycle
   end if
   if(mode==3.and.g/=qc_gene)cycle
   graph_visible=graph_visible+1
   col=shade(series_colour(1+mod(max(1,si)-1,7)),max(1,g),max(2,r%p%nref+1))
   select case(r%role(w))
   case(1);col=rgba(255,100,100,255)
   case(2);col=rgba(130,180,180,255)
   case(3);col=orange
   case(4);col=rgba(180,180,180,255)
   end select
   base=0
   if(mode==1.and.r%ncy>=6)base=early_read_baseline(r,w)
   if(mode==3)base=qw_base(w)
   name=r%sample(w);target=trim(r%target(w))//' / E'//trim(integer_text(r%ext(w)))//' R'//trim(integer_text(r%repn(w)))
   export_sample(w)=r%sample(w);export_target(w)=r%target(w)
   export_ext(w)=r%ext(w);export_rep(w)=r%repn(w)
   prevk=0;oldx=0;oldy=0;oldv=0;cq=r%cq(w)
   do k=1,min(r%ncy,r%npnt(w))
    if(mode==1.and.r%ncy<6)cycle
    v=r%y(k,w)-base
    if(mode==3)then
     if(v<=.1d0)then
      prevk=0;cycle
     end if
     v=log10(v)
    end if
    px=l+(r%x(k,w)-xlo)*pw/(xhi-xlo);py=t+ph-(v-ylo)*ph/(yhi-ylo)
    if(r%virtual==0.and.nint(r%x(k,w))/=prevk+1)prevk=0
    if(prevk>0.and.mode/=3)call aa_line(oldx,oldy,px,py,col,1d0,g>1,clip)
    if(px>=l.and.px<=l+pw.and.py>=t.and.py<=t+ph)then
     export_count=export_count+1
     export_xy(:,export_count)=[r%x(k,w),v]
     export_reaction(export_count)=w
     if(mode==3.and.k>=qw_lo(w).and.k<=qw_hi(w).and.qw_lo(w)>0)then
      call rectangle(nint(px)-2,nint(py)-2,5,5,rgba(255,240,140,255))
     else
      call rectangle(nint(px)-1,nint(py)-1,3,3,col)
     end if
    end if
    call hover_record(w,name,target,si,g,r%role(w),nint(r%x(k,w)),r%y(k,w)-base,cq,px,py,oldx,oldy,oldv,prevk)
    prevk=nint(r%x(k,w));oldx=px;oldy=py;oldv=r%y(k,w)-base
   end do
   if(show_cq.and.mode/=3.and.cq>=xlo.and.cq<=xhi.and.cq>0)then
    xx=l+nint((cq-xlo)*pw/(xhi-xlo));call rectangle(xx,t+ph-8,1,8,col)
   end if
  end do
  nk=0
  do key=1,388
   if(seen(key)==0)cycle
   nk=nk+1;keys(nk)=key
  end do
  right=l+pw+24;rows=max(1,(ph-58)/44);legend_page=min(legend_page,max(0,(nk-1)/rows))
  first=legend_page*rows+1;last=min(nk,first+rows-1)
  call label('Samples / controls',right,t-35,orange,1)
  call button(1173,0,'Show all',right+140,t-32,100,24,.true.)
  do i=first,last
   key=keys(i);name=''
   if(key<=r%ns)name=r%samples(key)
   select case(key)
   case(385);name='NTC'
   case(386);name='Extraction blank'
   case(387);name='Positive control'
   case(388);name='No-RT control'
   end select
   yy=t+(i-first)*44
   txt=trim(name);if(.not.sample_show(key,run))txt=trim(txt)//' (off)'
   call button(1160,key,'',right-4,yy-3,242,41,.true.)
   col=ink;if(.not.sample_show(key,run))col=rgba(130,110,130,255)
   call soft_panel(right-4,yy-3,242,41,10,panel)
   call label(trim(txt),right+8,yy+1,col,1)
   txt=trim(integer_text(seen(key)))//' curves | target Cq '
   if(nq(key)>0)then
    txt=trim(txt)//' '//trim(real_text(avg(key)/nq(key),2))
   else
    if(active)then
     txt=trim(txt)//' pending'
    else
     txt=trim(txt)//' not detected'
    end if
   end if
   call label(trim(txt),right+8,yy+20,purple,1)
  end do
  if(nk>rows)then
   call button(1161,-1,'<',right,t+ph-28,42,24,legend_page>0)
   call label(trim(integer_text(legend_page+1))//'/'//trim(integer_text((nk-1)/rows+1)),right+60,t+ph-24,purple,1)
   call button(1161,1,'>',right+125,t+ph-28,42,24,last<nk)
  end if
  if(mode==1)then
   call label('PCR cycle / integer observations',l,t+ph+34,purple,1)
  else
   call label('PCR cycle / integer observations',l+420,t+ph+34,purple,1)
  end if
  call label(trim(integer_text(graph_visible))//' / '//trim(integer_text(graph_total))//' reactions',l+pw-180,t-24,cyan,1)
  if(mode==1)call graph_toolbar(350,183)
  if(mode==2)call graph_toolbar(130,height-224)
  if(mode==3)call graph_toolbar(100,height-110)
  call draw_hover()
 end subroutine
 subroutine column_labels(n,sx,sy,names,midx,x0,x1,ytop,ybot,col)
  ! Places labels in a left and a right column with leader lines to their anchors, avoiding overlap.
  integer,intent(in)::n,x0,x1,ytop,ybot
  real(c_double),intent(in)::sx(n),sy(n),midx
  character(len=*),intent(in)::names(n)
  integer(c_int32_t),intent(in)::col
  integer::i,j,k,side,cnt,order(10),tmp,y,prev
  real(c_double)::lx
  integer::part,left,markx,marky,yy,first,last
  integer,parameter::synapse(7)=[3,4,5,6,7,8,9]
  do side=0,1
   cnt=0
   do i=1,n
    ! Do not let off-screen moving dyes create leader lines across navigation or the header.
    if(sx(i)<vx.or.sx(i)>vx+vw.or.sy(i)<vy.or.sy(i)>vy+vh)cycle
    if((side==0.and.sx(i)<midx).or.(side==1.and.sx(i)>=midx))then
     cnt=cnt+1;order(cnt)=i
    end if
   end do
   do i=1,cnt
    do j=i+1,cnt
     if(sy(order(j))<sy(order(i)))then
      tmp=order(i);order(i)=order(j);order(j)=tmp
     end if
    end do
   end do
   prev=ytop-24
   do k=1,cnt
    i=order(k);y=max(prev+22,nint(sy(i))-9);y=min(y,ybot-(cnt-k)*22);prev=y
    left=merge(x0,x1,side==0);part=0
    if(story_collect)then
     if(story_stage==2.and.i<=6)part=10+i
     if(story_stage==3.or.story_stage==4)then
      if(i<=7)part=synapse(i)
     else if(story_stage==5)then
      select case(trim(names(i)))
      case('RNA template (strand 1)');part=40
      case('Template strand 1');part=41
      case('Template strand 2');part=42
      case('DNA primer','Reverse primer');part=43
      case('Forward primer');part=44
      case('dNTPs (diffusing)');part=47
      case('Reporter dye');part=48
      case('Quencher dye');part=49
      case('Pol alpha CA proxy: 8UCU');part=50
      end select
     end if
     if(part==6.and.recognition==2)part=0
     if(part>0)story_label_box(:,part)=render_scale*[left,y,left+text_px(names(i),1)+1,y+font_height/2]
    end if
    if(story_collect.and.(story_stage==3.or.story_stage==4))then
     call rectangle(left-3,y-1,text_px(names(i),1)+6,font_height/2+2,bg)
     lx=real(merge(left+text_px(names(i),1)+4,left-4,side==0),c_double)
    else
     lx=merge(real(x0+8*len_trim(names(i))+14,c_double),real(x1-4,c_double),side==0)
    end if
    call label(trim(names(i)),left,y,merge(orange,col,part>0.and.(part==story_selected.or.part==story_hover)),1)
    call aa_line(lx,y+9d0,sx(i),sy(i),rgba(243,224,234,150),.6d0,.false.,[real(vx,c_double),real(vy,c_double),real(vx+vw,c_double),real(vy+vh,c_double)])
    markx=nint(sx(i))-2;marky=nint(sy(i))-2
    call rectangle(markx,marky,4,4,ink)
    if(part>0)then
     first=max(0,markx*render_scale);last=min(fw,(markx+4)*render_scale)-1
     do yy=max(0,marky*render_scale),min(fh,(marky+4)*render_scale)-1
      if(first<=last)story_ids(yy*fw+first+1:yy*fw+last+1)=int(part,c_int16_t)
     end do
    end if
   end do
  end do
 end subroutine
 function cq_text(v) result(t)
  real(c_double),intent(in)::v
  character(len=40)::t
  if(v<=0)then
   t='not detected'
  else
   t=real_text(v,2)
  end if
 end function
 integer(c_int) function native_optical_file(a,n) bind(c) result(ok)
  integer(c_int),value::n
  integer(c_int8_t),intent(in)::a(n)
  character(len=:),allocatable::s
  integer::i
  ok=0
  if(n<1.or.n>4194304)return
  allocate(character(len=n)::s)
  do i=1,n
   s(i:i)=achar(iand(int(a(i)),255))
  end do
  if(opt_load(s,n))ok=1
  tmessage=trim(op_note);dirty=.true.
  if(chosen>0)page=118
 end function
 ! Pure-dye calibration in Zenodo 10.5281/zenodo.18889778, HS IX EDS.
 ! Fractions are median receiver / primary-filter response across 96 wells at 60 C.
 ! Select by dye name so reordered panels and subsets retain donor direction.
 integer function calibrated_dye(name) result(k)
  character(len=*),intent(in)::name
  select case(upper(name))
  case('FAM'); k=1
  case('VIC'); k=2
  case('ROX'); k=3
  case('CY5'); k=4
  case default; k=0
  end select
 end function
 logical function calibrated_panel() result(ok)
  integer::i
  ok=cross_n(matrix_view)>=2
  do i=1,cross_n(matrix_view)
   if(calibrated_dye(matrix_view%cross_channels(i))==0)ok=.false.
  end do
 end function
 subroutine apply_calibration(preset)
  use iso_fortran_env, only: real64
  integer,intent(in)::preset
  real(real64),parameter::fast7500(4,4)=reshape([ &
   0.000000000_real64, 0.075558495_real64, 0.000000000_real64, 0.000000000_real64, &
   0.079480435_real64, 0.000000000_real64, 0.002765662_real64, 0.000000000_real64, &
   0.000818450_real64, 0.002097055_real64, 0.000000000_real64, 0.001324739_real64, &
   0.000833695_real64, 0.000357185_real64, 0.010008828_real64, 0.000000000_real64 ], [4,4])
  ! RByers commit f66662ed, Clear.Dcal Dye0:60:PR / Empty0:60:PR. Per-dye-plate median of
  ! (dye - empty) in the receiver divided by (dye - empty) in the primary.
  real(real64),parameter::cfx_clear(4,4)=reshape([ &
   0.000000000_real64, 0.045396158_real64, 0.002506206_real64, 0.000033004_real64, &
   0.067257587_real64, 0.000000000_real64, 0.009161767_real64, 0.002619829_real64, &
   0.011978667_real64, 0.011302802_real64, 0.000000000_real64, 0.012523616_real64, &
   0.028692425_real64, 0.008757355_real64, 0.041204243_real64, 0.000000000_real64 ], [4,4])
  integer::i,j,d,r
  if(active.or..not.calibrated_panel())return
  do i=1,cross_n(matrix_view)
   do j=1,cross_n(matrix_view)
    d=calibrated_dye(matrix_view%cross_channels(i));r=calibrated_dye(matrix_view%cross_channels(j))
    select case(preset)
    case(1484);matrix_view%cross_matrix(i,j)=fast7500(r,d)
    case(1485);matrix_view%cross_matrix(i,j)=cfx_clear(r,d)
    end select
   end do
  end do
  matrix_view%cross_enabled=1
 end subroutine
 logical function commit_matrix() result(ok)
  type(therapy_profile)::q
  integer::i,j,k,n,m,idx(tg)
  q=tp;n=cross_n(q);m=cross_n(matrix_view);ok=.false.
  do i=1,m
   k=1
   do while(k<=n)
    if(upper(q%cross_channels(k))==matrix_view%cross_channels(i))exit
    k=k+1
   end do
   if(k>tg)then
    tmessage='Channel capacity reached. Existing calibration retained.'
    matrix_view=tp;call sync_crosstalk(matrix_view);return
   end if
   q%cross_channels(k)=matrix_view%cross_channels(i);n=max(n,k);idx(i)=k
  end do
  do i=1,m
   do j=1,m
    q%cross_matrix(idx(i),idx(j))=matrix_view%cross_matrix(i,j)
   end do
  end do
  q%cross_enabled=matrix_view%cross_enabled;tp=q;ok=.true.
 end function
 subroutine draw_crosstalk_matrix()
  integer::i,j,n,x,y,cw,rh,id
  character(len=30)::t
  call label('CUSTOM CROSSTALK / DONOR TO RECEIVER',60,170,orange,2)
  t='Custom matrix: OFF';if(matrix_view%cross_enabled==1)t='Custom matrix: ON'
  call button(1481,0,trim(t),60,220,185,42,.not.active)
  call button(1482,0,'Zero all pairs',255,220,150,42,.not.active)
  call button(1483,0,'10% all pairs',415,220,160,42,.not.active)
  call button(1484,0,'Measured preset A',585,220,205,42,.not.active.and.calibrated_panel())
  call button(1485,0,'Measured preset B',800,220,235,42,.not.active.and.calibrated_panel())
  call label('Rows donate to columns. Values are percentages; diagonal is fixed at zero. Enter applies, Escape cancels.',60,285,cyan,1)
  call label('Mixing occurs within each physical well only. Singleplex wells receive no spillover.',60,315,purple,1)
  n=cross_n(matrix_view);cw=max(95,(width-360)/max(1,n));rh=max(36,min(48,(height-520)/max(1,n)))
  do j=1,n
   call label(trim(matrix_view%cross_channels(j)),280+(j-1)*cw,355,orange,1)
  end do
  do i=1,n
   y=390+(i-1)*rh;call label(trim(matrix_view%cross_channels(i))//' >',60,y+5,orange,1)
   do j=1,n
    x=280+(j-1)*cw;id=701+(i-1)*7+j-1
    if(i==j)then
     call label('--',x+20,y+5,purple,1)
    else
     t=trim(recipe_edit_value(id));if(therapy_edit==id)t=trim(edit_buffer)//'_'
     call button(1452,id,trim(t),x,y,cw-16,30,.not.active)
    end if
   end do
  end do
  call label('Measured presets use FAM, VIC, ROX and CY5. Values model optical response before dye compensation.',60,height-170,cyan,1)
  call label('Custom ON replaces the scenario 16 uniform preset; other selected faults are applied before this mixture.',60,height-140,purple,1)
  call label('Opening this page uses current panel channels, preserves matching pairs and zeros newly added pairs.',60,height-110,purple,1)
  call button(1008,0,'Back to configuration',60,height-65,280,42,.true.)
  call button(1003,0,'Save JSON profile',360,height-65,240,42,.not.active)
  call button(1002,0,'Start custom virtual runs',620,height-65,320,42,.not.active)
 end subroutine
 subroutine draw_optical_qc()
  integer::y,h,c,n,total,rows,first,last
  call label('OPTICAL QC / MATCHED MEASURED CONTROLS',60,170,orange,2)
  call button(1472,0,'Load .optical.csv controls',60,220,300,42,.true.)
  call button(1471,0,'Confirm matching / attach to this run',380,220,390,42,op_loaded.and.chosen>0)
  call button(1473,0,'Detach controls',790,220,190,42,chosen>0)
  if(chosen<1.or.chosen>hn)then
   call label('Load a measured run first, then attach its matched optical controls.',60,290,cyan,1);return
  end if
  call opt_evaluate(hist(chosen),chosen)
  call label('Optical assessment: '//trim(opt_verdict()),60,290,orange,2)
  call label(trim(op_note),60,335,ink,1)
  call label('Control set: '//trim(op_setid),60,370,cyan,1)
  call label('Assessed '//trim(integer_text(op_assessed))//' / '//trim(integer_text(op_eligible))//' candidate readings; corroborating '//trim(integer_text(op_supported))// &
   '; independent wells '//trim(integer_text(op_wells)),60,400,cyan,1)
  call label('Donor > receiver',60,440,purple,1)
  call label('Replicates',300,440,purple,1)
  call label('Measured slope',430,440,purple,1)
  call label('Lower bound',620,440,purple,1)
  call label('Minimum R2',810,440,purple,1)
  rows=max(1,(height-650)/25);total=count(op_required);opt_page=min(opt_page,max(0,(total-1)/rows));first=opt_page*rows+1;last=first+rows-1;n=0
  y=475
  do h=1,op_nc
   do c=1,op_nc
    if(.not.op_required(h,c))cycle
    n=n+1;if(n<first.or.n>last)cycle
    call label(trim(op_channels(h))//' > '//trim(op_channels(c)),60,y,ink,1)
    call label(trim(integer_text(op_n(h,c))),300,y,ink,1)
    call label(trim(real_text(op_slope(h,c),5)),430,y,cyan,1)
    call label(trim(real_text(min(1d10,op_lower(h,c)),5)),620,y,cyan,1)
    call label(trim(real_text(op_r2(h,c),4)),810,y,cyan,1);y=y+25
   end do
  end do
  call button(1474,-1,'Previous pairs',width-425,height-185,170,30,opt_page>0)
  call button(1474,1,'Next pairs',width-240,height-185,170,30,last<total)
  call label('Confirm same specimens, protocol, input and optical settings. Matching names alone cannot prove this.',60,height-140,purple,1)
  call label('Research heuristics: >=2 colour replicates; >2% supported spillover; >=2 corroborating physical wells.',60,height-108,purple,1)
  call button(1110,1,'Back to Research QC',60,height-65,280,42,.true.)
  call button(1112,0,'Export QC + control evidence',360,height-65,330,42,.true.)
 end subroutine
 subroutine draw_research_qc()
  ! Researcher view of the selected filed run: reaction curves, efficiency, reference stability,
  ! quantification with 95% intervals, controls, MIQE checklist and applicability.
  integer::i,g,s,y,k,ng,col1,lo,hi,rows,cols,line_no
  character(len=100)::stxt
  integer(c_int32_t)::c
  real(c_double)::f
  character(len=40),parameter::tabs(5)=[character(len=40)::'Summary and flags','Reactions and efficiency', &
   'References and quantification','Controls','MIQE and applicability']
  if(chosen<1.or.chosen>hn)then
   page=102;return
  end if
  call rq_analyse(hist(chosen),chosen)
  ng=hist(chosen)%p%nref+1;qc_gene=1+modulo(qc_gene-1,ng)
  call label('RESEARCH QC / run '//trim(integer_text(hist(chosen)%serial))//' / '// &
   merge('VIRTUAL synthetic data ','IMPORTED raw curves    ',hist(chosen)%virtual==1),60,150,cyan,1)
  c=rgba(120,240,140,255);if(q_verdict_run==2)c=orange;if(q_verdict_run==3)c=rgba(255,90,110,255)
  call label('Research screen: '//trim(verdict_text(q_verdict_run)),60,178,c,2)
  call button(1470,0,'Optical controls',width-265,170,205,34,.true.)
  call label('Policy '//qc_policy_id//': research heuristics, not validated acceptance criteria.',420,190,purple,1)
  do i=1,5
   call button(1110,i,trim(tabs(i)),60+(i-1)*(width-120)/5,225,(width-140)/5,36,i/=qc_tab)
  end do
  y=290
  select case(qc_tab)
  case(1)
   rows=12;qc_flags_page=min(qc_flags_page,max(0,(q_nf-1)/rows))
   lo=qc_flags_page*rows+1;hi=min(q_nf,lo+rows-1)
   call label('Flags '//trim(integer_text(lo))//' - '//trim(integer_text(hi))//' of '//trim(integer_text(q_nf)),60,y,orange,1);y=y+28
   do i=lo,hi
    c=ink;if(q_sev(i)==3)c=rgba(255,110,120,255);if(q_sev(i)==2)c=orange;if(q_sev(i)==1)c=rgba(120,240,140,255)
    call label(trim(verdict_text(q_sev(i))),60,y,c,1);call label(trim(q_flag(i)),150,y,ink,1);y=y+24
   end do
   call button(1113,-1,'Previous flags',width-400,height-280,170,34,qc_flags_page>0)
   call button(1113,1,'Next flags',width-215,height-280,150,34,hi<q_nf)
   y=height-230;call label('Sample verdicts (paged; full details in export)',60,y,orange,1);y=y+26
   qc_sample_page=min(qc_sample_page,max(0,(hist(chosen)%ns-1)/12));lo=qc_sample_page*12+1;hi=min(hist(chosen)%ns,lo+11)
   cols=max(1,(width-120)/230)
   do s=lo,hi
    c=rgba(120,240,140,255);if(q_verdict(s)==2)c=orange;if(q_verdict(s)==3)c=rgba(255,110,120,255)
    stxt=hist(chosen)%samples(s)
    if(len_trim(stxt)>18)stxt=stxt(1:18)//'...'
    call label(trim(stxt)//': '//trim(verdict_text(q_verdict(s))),60+mod(s-lo,cols)*230,y+((s-lo)/cols)*24,c,1)
   end do
   call button(1114,-1,'Previous samples',width-400,height-110,170,34,qc_sample_page>0)
   call button(1114,1,'Next samples',width-215,height-110,150,34,hi<hist(chosen)%ns)
  case(2)
   call label('Target',60,y,purple,1);call label('n',300,y,purple,1);call label('Amp. factor mean',360,y,purple,1)
   call label('SD',560,y,purple,1);call label('Assumed',650,y,purple,1);call label('Example bias at dCq=-5',760,y,purple,1);y=y+26
   do g=1,ng
    call label(trim(hist(chosen)%p%genes(g)),60,y,ink,1);call label(trim(integer_text(qt_n(g))),300,y,ink,1)
    stxt='N/A';if(qt_n(g)>0)stxt=real_text(qt_eff(g),3)
    call label(trim(stxt),360,y,ink,1)
    stxt='N/A';if(qt_n(g)>1)stxt=real_text(qt_esd(g),3)
    call label(trim(stxt),560,y,ink,1)
    call label(trim(real_text(hist(chosen)%p%efficiency,3)),650,y,ink,1)
    f=0;if(qt_eff(g)>1)f=100*((hist(chosen)%p%efficiency/qt_eff(g))**5-1)
    stxt='N/A';if(qt_n(g)>0)stxt=trim(real_text(f,1))//' %'
    call label(trim(stxt),760,y,ink,1);y=y+24
   end do
   y=y+16
   call label('Reactions: '//trim(hist(chosen)%p%genes(qc_gene))//', all samples (log-linear window = bright points)',60,y,orange,1)
   call button(1111,-1,'< Target',width-360,y-8,140,32,.true.);call button(1111,1,'Target >',width-210,y-8,140,32,.true.)
   call label('log10 baseline-corrected fluorescence',100,y+18,purple,1)
   call interactive_graph(hist(chosen),100,y+40,width-410,height-y-185,3)
  case(3)
   call label('Reference gene',60,y,purple,1);call label('Panel M',330,y,purple,1);call label('Reading',480,y,purple,1);y=y+26
   do g=2,ng
    call label(trim(hist(chosen)%p%genes(g)),60,y,ink,1);stxt='N/A';if(q_m_valid(g))stxt=real_text(q_m(g),3)
    call label(trim(stxt),330,y,ink,1)
    if(.not.q_m_valid(g))then
     call label('N/A: insufficient complete reference panel',480,y,purple,1)
    else if(q_m(g)<.5d0)then
     call label('low observed pairwise variability',480,y,rgba(120,240,140,255),1)
    else if(q_m(g)<1d0)then
     call label('review against study design',480,y,orange,1)
    else
     call label('unstable: replace or add references',480,y,rgba(255,110,120,255),1)
    end if
    y=y+24
   end do
   if(ng<3)call label('geNorm needs at least two reference genes and two samples.',60,y,purple,1)
   do i=1,q_nv
    if(q_v(i)<.15d0)then
     call label('Pairwise variation V'//trim(integer_text(i+1))//'/'//trim(integer_text(i+2))//' = '//trim(real_text(q_v(i),3))//' (< 0.15: heuristic only)',60,y,ink,1)
    else
     call label('Pairwise variation V'//trim(integer_text(i+1))//'/'//trim(integer_text(i+2))//' = '//trim(real_text(q_v(i),3))//' (>= 0.15: investigate design)',60,y,ink,1)
    end if
    y=y+24
   end do
   y=y+18
   if(hist(chosen)%p%mode==1)then
    call label('Relative quantity of '//trim(hist(chosen)%p%genes(1))//' vs '//trim(hist(chosen)%samples(1))// &
     ' (efficiency-corrected, all references)',60,y,orange,1)
   else
    call label('Relative DNA target/reference index vs sample 1; not a copy ratio',60,y,orange,1)
   end if
   y=y+28
   call label('Sample',60,y,purple,1);call label('Verdict',190,y,purple,1);call label('NRQ',300,y,purple,1)
   call label('Technical interval',400,y,purple,1);call label('+ efficiency uncertainty',620,y,purple,1)
   call label('2^-ddCq',860,y,purple,1);call label('Ref. shift',990,y,purple,1)
   y=y+26
   rows=max(1,(height-y-145)/24);qc_sample_page=min(qc_sample_page,max(0,(hist(chosen)%ns-1)/rows))
   lo=qc_sample_page*rows+1;hi=min(hist(chosen)%ns,lo+rows-1)
   do s=lo,hi
    call label(trim(hist(chosen)%samples(s)),60,y,ink,1);call label(trim(verdict_text(q_verdict(s))),190,y,ink,1)
    if(q_ok(s))then
     call label(trim(real_text(q_nrq(s),4)),300,y,ink,1)
     if(s==1)then
      call label('calibrator (defined as 1)',400,y,purple,1)
     else if(q_ci(s))then
      call label(trim(real_text(q_lo(s),3))//' - '//trim(real_text(q_hi(s),3)),400,y,ink,1)
      if(q_ci2(s))then
       call label(trim(real_text(q_lo2(s),3))//' - '//trim(real_text(q_hi2(s),3)),620,y,ink,1)
      else
       call label('N/A (n<2 for a factor)',620,y,purple,1)
      end if
     else
      call label('N/A: single or pooled extraction reps',400,y,purple,1)
     end if
     call label(trim(real_text(q_dd(s),4)),860,y,ink,1);call label(trim(real_text(q_refshift(s),2)),990,y,ink,1)
    else
     call label('not quantifiable (target or reference not detected)',330,y,purple,1)
    end if
    y=y+24
   end do
   call label('Technical: fixed factors, independent Cq errors. +Efficiency: adds factor SE (delta method). Neither covers biological variance.',60,y+12,purple,1)
   call button(1114,-1,'Previous samples',width-400,height-110,170,34,qc_sample_page>0)
   call button(1114,1,'Next samples',width-215,height-110,150,34,hi<hist(chosen)%ns)
  case(4)
   call label('Target',60,y,purple,1);call label('NTC Cq [n/plan]',300,y,purple,1);call label('Blank Cq [n/plan]',440,y,purple,1)
   call label('Positive Cq',580,y,purple,1);call label('No-RT Cq',740,y,purple,1);call label('gDNA fraction',900,y,purple,1);y=y+26
   do g=1,ng
    call label(trim(hist(chosen)%p%genes(g)),60,y,ink,1)
    stxt=trim(cq_text(q_ntc(g)))//' ['//trim(integer_text(q_controls(1,g)))//'/'//trim(integer_text(hist(chosen)%p%controls(1)))//']'
    call label(trim(stxt),300,y,ink,1)
    stxt=trim(cq_text(q_blank(g)))//' ['//trim(integer_text(q_controls(2,g)))//'/'//trim(integer_text(hist(chosen)%p%controls(2)))//']'
    call label(trim(stxt),440,y,ink,1)
    stxt=trim(cq_text(q_pos(g)))//' ['//trim(integer_text(q_controls(3,g)))//'/'//trim(integer_text(hist(chosen)%p%controls(3)))//']'
    call label(trim(stxt),580,y,ink,1)
    if(hist(chosen)%p%mode==1)then
     stxt=trim(cq_text(q_nort(g)))//' ['//trim(integer_text(q_controls(4,g)))//'/'//trim(integer_text(hist(chosen)%p%controls(4)))//']'
     call label(trim(stxt),740,y,ink,1)
     call label('Not estimable: unmatched control',900,y,purple,1)
    else
     call label('n/a (DNA assay)',740,y,purple,1)
    end if
    y=y+24
   end do
   y=y+20
   call label('Rules: negative-control amplification or missing planned controls = FAIL. No gDNA percentage is inferred.',60,y,ink,1);y=y+24
   call label('Melt-curve or gel specificity is not available in this application; confirm product identity before interpreting low-level signals.',60,y,purple,1)
   y=y+24
   call label('Common-mode check: mean reference Cq shift > 1.5 cycles vs the calibrator suggests input, RNA quality or inhibition differences.',60,y,purple,1)
  case(5)
   used=0;call miqe_lines(hist(chosen));call newline();call applicability_lines()
   k=1;col1=y;line_no=0;rows=max(1,(height-y-140)/24)
   do i=1,used
    if(work(i:i)==achar(10))then
     c=ink
     if(index(work(k:i-1),'[ADD]')>0)c=orange
     if(index(work(k:i-1),'NOT ')>0)c=rgba(255,140,150,255)
     if(index(work(k:i-1),'USE ')>0)c=rgba(120,240,140,255)
     if(line_no>=qc_text_page*rows.and.line_no<(qc_text_page+1)*rows)then
      if(i-1>=k)call label(work(k:i-1),60,y,c,1)
      y=y+24
     end if
     line_no=line_no+1;k=i+1
    end if
   end do
   used=0
   call button(1115,-1,'Previous text',width-400,height-110,170,34,qc_text_page>0)
   call button(1115,1,'More text',width-215,height-110,150,34,(qc_text_page+1)*rows<line_no)
  end select
  call button(1112,0,'Export QC report (ZIP: text + CSV)',60,height-55,380,40,.true.)
  call button(1005,0,'Back to quality review',460,height-55,260,40,.true.)
  call label('Exploratory metrics; methods and limitations in exported report.',760,height-44,purple,1)
 end subroutine
 ! r7: console-style chapter column on the left of the full-screen story. Original artwork:
 ! stacked bars with an index block, the chapter name and its narration length.
 subroutine chapter_menu(mx)
  integer,intent(in)::mx
  integer::i,yy,bh,gap,top,avail
  integer(c_int32_t)::barcol,txtcol
  top=190;gap=6
  avail=(height-280)-top
  bh=max(26,min(54,avail/9-gap))
  call rectangle(0,110,14,height-374,orange)
  call label('CHAPTERS',40,124,orange,1)
  if(story_chapter==3.or.story_chapter==9)then
   call button(1600,0,'Inspect peptide-HLA',28,146,mx-66,36,.true.)
  else
   call label('MISSY CATRINA',40,152,purple,1)
  end if
  do i=1,9
   yy=top+(i-1)*(bh+gap)
   barcol=rgba(70,46,66,255);txtcol=ink
   if(i<story_chapter)barcol=rgba(48,34,48,255)
   if(i==story_chapter)then
    barcol=rgba(176,112,180,255);txtcol=bg
   end if
   ! the clickable area is placed first, then the bar and its text are drawn on top of it
   call button(1100,i,'',28,yy,mx-66,bh,i/=story_chapter)
   call soft_panel(28,yy,mx-66,bh,bh/2,barcol)
   call rectangle(28,yy+4,8,bh-8,series_colour(1+mod(i-1,7)))
   call label(trim(integer_text(i)),50,yy+bh/2-11,txtcol,1)
   call label(trim(chapter_tab(i)),78,yy+bh/2-11,txtcol,1)
   if(i>=4.and.i<=8.and..not.(i==story_chapter.and.lesson_molecule))then
    call label('CHART',mx-134,yy+bh/2-11,txtcol,1)
   else
    call label('SCENE',mx-134,yy+bh/2-11,txtcol,1)
   end if
   call label(trim(mmss(chapter_seconds(i))),mx-78,yy+bh/2-11,txtcol,1)
  end do
 end subroutine
 ! r7: a chapter, presented full screen. Only the narration control, the loading state and the
 ! way back are on screen; the visualisation itself fills the canvas.
 subroutine draw_chapter_full()
  integer::y,sh,mx,j,vtop
  real(c_double)::blend,sx(10),sy(10),zz
  character(len=60)::st
  nb=0;mx=330;sh=height-400
  call label(trim(integer_text(story_chapter))//'.  '//trim(chapter_title(story_chapter)),350,118,orange,2)
  if(story_chapter>=4.and.story_chapter<=8.and..not.lesson_molecule)then
   call draw_lesson_plot()
  else
  blend=max(0d0,min(1d0,(story_depth-380d0)/270d0))
  if(blend<=0.or.blend>=1)call begin_story_parts()
  scene_px=scene_pan_x;scene_py=scene_pan_y
  vtop=240;if(story_stage==5)vtop=300
  sh=height-270-vtop;mx=330
  if(story_depth<650)then
   vx=mx+20;vy=vtop;vw=width-mx-80;vh=sh
   call set_view_zoom(scene_zoom*(1d0+5d0*min(1d0,story_depth/550d0)))
   call scene_centre_on(tumour_site,min(1d0,story_depth/260d0))
   scene_px=scene_px+scene_pan_x;scene_py=scene_py+scene_pan_y
   call draw_anatomy()
   if(blend>0d0)call rectangle(mx,120,width-mx,sh+20,rgba(30,20,28,nint(235*blend)))
  end if
  if(blend<=0d0)call shade_story_selection()
  if(blend>0d0)then
   vw=max(80,nint(2*tumour_sr+blend*(width-mx-80-2*tumour_sr)))
   vh=max(70,nint(2*tumour_sr+blend*(sh-2*tumour_sr)))
   vx=nint(tumour_sx+blend*(mx+20+(width-mx-80)*.5d0-tumour_sx))-vw/2
   vy=nint(tumour_sy+blend*(vtop+sh*.5d0-tumour_sy))-vh/2
   scene_px=scene_pan_x;scene_py=scene_pan_y
   ! the molecular and cell scenes are scaled to sit inside the frame, never cropped
   if(story_stage==5)then
    call set_view_zoom(scene_zoom*.78d0)
   else
    call set_view_zoom(scene_zoom*(1d0+.5d0*min(1d0,max(0,story_depth-650)/350d0)))
   end if
   if(story_stage==5)then
    if(.not.ready)call md_reset(2)
    call md_draw()
   else
    call draw_cell_scene()
   end if
   call shade_story_selection()
   do j=1,micro_n
    call scene_project(micro_anchor(:,j),sx(j),sy(j),zz)
   end do
   if(micro_n>0.and.scene_labels_on)call column_labels(micro_n,sx(1:micro_n),sy(1:micro_n),micro_name(1:micro_n),vx+vw*.5d0,350,width-255,235,height-315,ink)
   if(story_stage==5)then
    call label(trim(md_stage)//' | '//trim(real_text(temp,0))//' C',350,236,orange,1)
    call label('Teaching molecular model; 8UCU proxy; not a PRAME assay.',350,264,purple,1)
    call label('Reporter emission (toy FRET model): '//trim(real_text(100*emission,1))//' %',350,height-305,cyan,1)
   end if
  end if
  end if
  story_collect=.false.
  ! the caption strip and the menu column are painted over anything the scene drew under them
  call rectangle(0,height-262,width,262,bg)
  call rectangle(0,height-264,width,2,rgba(70,50,66,255))
  call rectangle(0,110,mx,height-374,bg)
  if(story_chapter<4.or.story_chapter>8.or.lesson_molecule)then
  ! The atlas/cell crossfade blends two unrelated magnifications. Only show
  ! a dimensional bar when its own scene fills the viewport.
  if(story_depth<=380)then
   vh=sh;call body_scale_bar(width-80,height-290)
  else if(story_depth<650)then
   call scale_note('Atlas (cm/mm) to cell model (Âµm) | changing scale',width-80,height-322)
  else if(story_stage==2)then
   call scale_note('Cell cutaway | enlarged schematic',width-80,height-322)
   call draw_size_ladder(width-300,177,0._real64)
  else if(story_stage==5)then
   call scale_note('Molecular model | schematic scale',width-80,height-322)
   call draw_size_ladder(width-300,177,0._real64)
  else
   vh=sh;call cell_scale_bar(width-80,height-300)
  end if
  end if
  if(story_projection)then
   call set_view_zoom(scene_zoom);scene_px=0;scene_py=0
   if((story_chapter==3.or.story_chapter==9).and.recognition==1)then
    call label('Experimental peptide-HLA structure / simulated cell placement and motion',350,height-286,purple,1)
   else
    call label('Simulated teaching scene',350,height-286,purple,1)
   end if
   return
  end if
  mx=330;call chapter_menu(mx)
  if(scene_on_page())call draw_scene_controls()
  if(story_chapter==4.or.story_chapter==5)then
   st='Molecular illustration';if(lesson_molecule)st='Live assay curves'
   if(lesson_molecule)then
    call button(1157,0,trim(st),width-290,266,260,28,.true.)
   else
    call button(1157,0,trim(st),width-290,151,260,28,.true.)
   end if
  end if
  call set_view_zoom(scene_zoom);scene_px=0;scene_py=0
  y=height-246
  call label(trim(chapter_line(story_chapter,1)),60,y,ink,1);y=y+34
  call label(trim(chapter_line(story_chapter,2)),60,y,purple,1)
  select case(audio_state)
  case(1);st='Loading narration - '//trim(mmss(chapter_seconds(story_chapter)))
  case(2);st='Narration '//trim(mmss(audio_pos))//' / '//trim(mmss(chapter_seconds(story_chapter)))
  case(3);st='Paused '//trim(mmss(audio_pos))//' / '//trim(mmss(chapter_seconds(story_chapter)))
  case(4);st='Chapter finished'
  case default;st='Narration '//trim(mmss(chapter_seconds(story_chapter)))
  end select
  call label(trim(st),60,height-178,rgba(255,190,120,255),1)
  if(story_chapter==3.or.story_chapter==9)then
   select case(recognition)
   case(1);call label('Experimental peptide-HLA trace. Cell placement and motion are simulated.',60,height-150,purple,1)
   case(2);call label('Simulated peptide removal from the experimental scaffold.',60,height-150,purple,1)
   case default;call label('Simulated HLA mismatch. Inspect peptide-HLA opens the matched experimental reference.',60,height-150,purple,1)
   end select
  else
  call label('Synthetic teaching data; AI narration. Molecular motion is illustrative and independent of the assay engine.',60,height-150,purple,1)
  end if
  call button(1131,0,'Narration play/pause',width-700,height-120,200,50,.true.)
  st='Play all chapters';if(play_all)st='Playing all chapters'
  call button(1142,0,trim(st),width-490,height-120,230,50,.true.)
  call button(1141,0,'Home',width-250,height-120,150,50,.true.)
 end subroutine
 ! PhysiCell 1.14.2, Cell::update_motility_vector and UniformOnUnitSphere,
 ! BSD-3-Clause, revision dbd3499250141b27600e91e501c54c46f68f2763.
 ! Fixed dt/persistence, normalized 3-D direction mixture, constant speed.
 ! The fixed +X scene bias does not depend on tumor position or antigen expression.
 ! Distances and time are illustrative. No experiment RNG, kinetics or history is used.
 real(c_double) function track_uniform(seed) result(u)
  integer(c_int64_t),intent(inout)::seed
  seed=mod(48271_c_int64_t*seed,2147483647_c_int64_t)
  u=real(seed,c_double)/2147483647d0
 end function
 subroutine make_tcell_track()
  real(c_double),parameter::bias=.72d0,step=.027d0,duration_ratio=.15d0,pi=acos(-1d0)
  real(c_double)::heading(3),trial(3),at(3),step_vec(3),rel(3),az,z,r,bb,disc,hit,renew
  integer(c_int64_t)::seed
  integer::i,turns
  seed=24017;turns=0;heading=[1d0,0d0,0d0];turn_log=0
  tcell_path(:,1)=[-1.42d0,-.08d0,.22d0];track_count=1
  do i=2,track_capacity
   renew=track_uniform(seed)
   if(i==2.or.renew<duration_ratio)then
    z=2*track_uniform(seed)-1;az=2*pi*track_uniform(seed);r=sqrt(max(0d0,1-z*z))
    heading=(1-bias)*[r*cos(az),r*sin(az),z]+[bias,0d0,0d0]
    heading=heading/sqrt(sum(heading**2));turns=turns+1
   end if
   at=tcell_path(:,i-1);step_vec=step*heading;trial=at+step_vec
   if(sum((trial-tumor_pos)**2)<=(tcell_radius+tumor_radius)**2)then
    rel=at-tumor_pos;bb=dot_product(rel,heading)
    disc=bb**2-(sum(rel**2)-(tcell_radius+tumor_radius)**2)
    hit=max(0d0,min(step,-bb-sqrt(max(0d0,disc))))
    tcell_path(:,i)=at+hit*heading;track_count=i;turn_log(i)=turns
    exit
   end if
   tcell_path(:,i)=trial;track_count=i;turn_log(i)=turns
  end do
 end subroutine
 subroutine track_position(at,index_,phase,gap)
  real(c_double),intent(out)::at(3),gap
  integer,intent(out)::index_,phase
  real(c_double)::p
  p=tcell_clock*(track_count-1);index_=min(track_count,1+int(p))
  at=tcell_path(:,index_)+(p-int(p))*(tcell_path(:,min(track_count,index_+1))-tcell_path(:,index_))
  gap=max(0d0,sqrt(sum((at-tumor_pos)**2))-tcell_radius-tumor_radius)
  phase=1;if(tcell_clock>=.5d0)phase=2;if(tcell_clock>=1d0)phase=3
 end subroutine
 subroutine draw_tcell_track()
  real(c_double)::at(3),disp(3),n(3),anchor(3),tip(3),a(3),b(3),gap,angle,z,r,camera(5),sx,sy,sz
  real(c_double)::forward(3),side(3),up(3)
  integer::idx,phase,i,h,view(4),bx,by
  character(len=25)::name,state,camera_name
  call track_position(at,idx,phase,gap)
  select case(phase)
  case(1);name='Persistent motion'
  case(2);name='Approach'
  case(3);name='Surface contact'
  end select
  call label('Follow a T cell',60,158,orange,2)
  call label(trim(name)//'  |  Simulated trajectory  |  '//trim(integer_text(nint(100*tcell_clock)))//' %  |  Membrane gap: '// &
   trim(real_text(gap/(2*tcell_radius),2))//' T-cell diameters',60,208,ink,1)
  call label('Time between turns is a teaching parameter. The walk has a fixed directional bias; PRAME supplies no steering signal.',60,239,purple,1)
  call button(1517,0,'Cell product and blood assay',width-425,156,355,42,.true.)
  view=[vx,vy,vw,vh];camera=[scene_yaw,scene_pitch,scene_px,scene_py,scene_zoom_eff]
  vx=60;vy=280;vw=width-120;h=height-vy-182;vh=h
  call rectangle(vx,vy,vw,vh,panel);call scene_clear_depth()
  scene_yaw=-.14d0;scene_pitch=.22d0;scene_px=0;scene_py=0
  disp=[0d0,0d0,0d0];scene_zoom_eff=min(1.05d0,real(vw,c_double)/vh*.55d0)
  if(track_follow)then
   disp=at;scene_zoom_eff=min(2.4d0,real(vw,c_double)/vh*.93d0)
   scene_px=-.14d0*vw
  end if
  call scene_sphere(tumor_pos-disp,tumor_radius,rgba(117,76,124,255))
  ! Sparse membrane markers remain anchored to the tumor surface as the camera moves.
  do i=1,23
   z=1d0-2d0*(i-.5d0)/23d0;r=sqrt(1-z*z);angle=2.39996323d0*i
   n=[r*cos(angle),r*sin(angle),z];anchor=tumor_pos+tumor_radius*n-disp;tip=anchor+.026d0*n
   call scene_segment(anchor,tip,.010d0,purple);call scene_sphere(tip,.016d0,orange)
  end do
  do i=1,idx-1
   call scene_segment(tcell_path(:,i)-disp,tcell_path(:,i+1)-disp,.010d0,cyan)
   if(mod(i-1,8)==0)call scene_sphere(tcell_path(:,i)-disp,.018d0,ink)
  end do
  if(idx<track_count)call scene_segment(tcell_path(:,idx)-disp,at-disp,.010d0,cyan)
  i=min(track_count-1,idx);forward=tcell_path(:,i+1)-tcell_path(:,i);forward=forward/sqrt(sum(forward**2))
  side=[-forward(2),forward(1),0d0];side=side/sqrt(sum(side**2))
  up=[-forward(3)*side(2),forward(3)*side(1),forward(1)*side(2)-forward(2)*side(1)]
  call scene_sphere(at-disp-.025d0*forward,.095d0,rgba(152,126,207,255))
  call scene_sphere_mode(at-disp,tcell_radius,rgba(64,171,168,255),1)
  ! Highlight the moving leading edge on the membrane, in its instantaneous travel direction.
  do i=0,15
   angle=i*acos(-1d0)/8
   n=.87d0*forward+.493d0*(cos(angle)*side+sin(angle)*up)
   call scene_sphere(at-disp+(tcell_radius-.009d0)*n,.010d0,rgba(208,246,171,255))
  end do
  do i=1,12
   z=1d0-2d0*(i-.5d0)/12d0;r=sqrt(1-z*z);angle=2.39996323d0*i
   n=[r*cos(angle),r*sin(angle),z];anchor=at+tcell_radius*n-disp;tip=anchor+.016d0*n
   call scene_segment(anchor,tip,.006d0,cyan)
  end do
  if(phase==3)then
   n=(at-tumor_pos)/sqrt(sum((at-tumor_pos)**2));anchor=tumor_pos+n*tumor_radius-disp
   call scene_sphere(anchor,.018d0,ink)
  end if
  a=at-disp+[0d0,0d0,tcell_radius];b=tumor_pos-disp+[0d0,0d0,tumor_radius]
  call scene_project(a,sx,sy,sz)
  bx=max(vx+8,min(vx+vw-95,nint(sx)-20));by=max(vy+5,min(vy+vh-27,nint(sy)-30))
  call label('T cell',bx,by,cyan,1)
  call scene_project(b,sx,sy,sz)
  if(sx>vx+10.and.sx<vx+vw-20)then
   bx=max(vx+8,min(vx+vw-220,nint(sx)-48));by=max(vy+5,min(vy+vh-27,nint(sy)-32))
   call label('PRAME-positive tumor cell',bx,by,purple,1)
  end if
  call label('Cyan trail: traveled path   |   Violet: nucleus   |   Pale rim: leading edge   |   Orange: surface markers',vx+14,vy+vh-31,ink,1)
  vx=view(1);vy=view(2);vw=view(3);vh=view(4)
  scene_yaw=camera(1);scene_pitch=camera(2);scene_px=camera(3);scene_py=camera(4);scene_zoom_eff=camera(5)
  call label('Contact brings the membranes together. Recognition requires a matching peptide-HLA and receptor; contact alone cannot establish it.',60,height-159,purple,1)
  camera_name='Follow camera';if(track_follow)camera_name='Overview camera'
  state='Play';if(track_play)state='Pause';if(tcell_clock>=1)state='Replay'
  call button(1512,0,trim(state),60,height-92,92,36,.true.)
  call button(1513,0,'Restart',162,height-92,105,36,.true.)
  call button(1514,-1,'Previous phase',277,height-92,156,36,tcell_clock>0)
  call button(1514,1,'Next phase',443,height-92,132,36,tcell_clock<1)
  call button(1515,0,trim(camera_name),585,height-92,180,36,.true.)
  call button(1516,0,'Back to chapter',width-265,height-92,200,36,.true.)
 end subroutine
 pure real(c_double) function teaching_read(i,desired) result(raw)
  integer,intent(in)::i
  real(c_double),intent(in)::desired
  real(c_double)::mid
  mid=desired+log(4000d0/150d0-1)/log(2d0)
  raw=50d0+4000d0/(1d0+exp(log(2d0)*(mid-i)))
 end function
 subroutine start_cell_product()
  integer::i
  if(.not.allocated(product_assay))allocate(product_assay)
  ! Private synthetic PBMC example, independent of the experiment and the tumor RNA assay.
  product_assay%p%mode=2;product_assay%p%cycles=45;product_assay%p%threshold=150
  product_assay%p%genes(1)='VECTOR';product_assay%p%nref=0
  product_assay%p%std_b=34.4d0;product_assay%p%std_m=-3.32d0;product_assay%p%dna_ng=100
  product_assay%nm=1;product_assay%si(1)=1;product_assay%role(1)=0;product_assay%target(1)='VECTOR'
  product_assay%storedcq(1)=0;product_assay%ncy=0;product_assay%npnt(1)=0;product_assay%cq(1)=0
  do i=1,45
   product_assay%x(i,1)=i;product_assay%y(i,1)=teaching_read(i,24.5d0)
  end do
  product_clock=0;product_play=.true.;product_reads=0;product_copies=0
 end subroutine
 subroutine product_position(s,f,g,count_cells)
  integer,intent(out)::s,g,count_cells
  real(c_double),intent(out)::f
  integer::n
  logical::ok
  s=min(5,1+int(product_clock));f=product_clock-(s-1)
  g=0;count_cells=0
  if(s==3)then
   g=min(3,int(4*f));count_cells=2**g
  end if
  n=0;if(s==5)n=min(45,int(45*f))
  if(n/=product_reads)then
   product_reads=n;product_assay%ncy=n;product_assay%npnt(1)=n;call calculate_cq(product_assay)
   product_copies=0
   if(product_assay%cq(1)>0)call vector_copies_ug(product_assay,1,product_copies,ok)
  end if
 end subroutine
 subroutine product_cell(p,r,marked)
  real(c_double),intent(in)::p(3),r
  logical,intent(in)::marked
  integer::j
  real(c_double)::angle,n(3),a(3),b(3)
  call scene_sphere(p+[.03d0*r,-.23d0*r,.02d0*r],.54d0*r,purple)
  call scene_sphere_mode(p,r,cyan,1)
  if(.not.marked)return
  do j=0,5
   angle=(j+.25d0)*acos(-1d0)/3;n=[cos(angle),-.18d0,sin(angle)];n=n/sqrt(sum(n*n))
   a=p+r*n;b=a+.17d0*r*n
   call scene_segment(a,b,.032d0*r,orange)
   call scene_segment(b,b+.13d0*r*[n(1)-n(3),n(2),n(1)+n(3)],.028d0*r,orange)
   call scene_segment(b,b+.13d0*r*[n(1)+n(3),n(2),n(3)-n(1)],.028d0*r,orange)
  end do
 end subroutine
 subroutine draw_cell_product()
  integer::s,g,cells,i,x,y,w,h,rx,rw,view(4),ax,ay,aw,ah,j,n
  real(c_double)::f,camera(5),a(3),b(3),v(3),spread,xx,yy,lastx,lasty,cut,clip(4)
  character(len=34),parameter::titles(5)=[character(len=34)::'Collection','Receptor expression','Cell division in culture', &
   'Intravenous infusion','Blood DNA monitoring']
  character(len=12)::play
  call product_position(s,f,g,cells)
  call label('Cell product and blood assay',60,158,orange,2)
  call label(trim(integer_text(s))//' / 5    '//trim(titles(s)),60,208,ink,1)
  x=60;y=261;w=(width-150)/2;h=height-y-164;rx=x+w+22;rw=width-rx-60
  call rectangle(x,y,w,h,panel);call rectangle(rx,y,rw,h,panel)
  view=[vx,vy,vw,vh];camera=[scene_yaw,scene_pitch,scene_px,scene_py,scene_zoom_eff]
  vx=x;vy=y+45;vw=w;vh=h-110;scene_yaw=.10d0;scene_pitch=.17d0;scene_px=0;scene_py=0
  scene_zoom_eff=min(1.05d0,real(w,c_double)/max(1,vh)*.59d0);call scene_clear_depth()
  select case(s)
  case(1)
   call label('Patient-derived T cells',x+14,y+10,cyan,1)
   do j=0,4
    a=[-1.6d0+.36d0*j+1.05d0*f,.10d0*sin(1d0*j),.18d0*cos(1.6d0*j)]
    if(j==2)then
     call product_cell(a,.27d0,.false.)
    else
     call scene_sphere(a,.14d0,rgba(176,85,100,255))
    end if
   end do
   call label('Collection',rx+16,y+16,orange,2)
   call label('Blood supplies the starting T cells.',rx+16,y+92,ink,1)
   call label('Cyan cell: a T cell. Red: other blood cells.',rx+16,y+132,purple,1)
   call label('Objects illustrate cell types; they do not count a collection.',rx+16,y+172,ink,1)
  case(2)
   call label('From instructions to surface receptor',x+14,y+10,cyan,1)
   call product_cell([.25d0,0d0,0d0],.70d0,f>=.55d0)
   if(f<.55d0)then
    a=[-1.28d0+1.5d0*f/.55d0,-.55d0,0d0]
    do i=0,4
     b=a+[.075d0*i,0d0,.09d0*cos(1.3d0*i)]
     call scene_segment(b,b+[0d0,0d0,.16d0],.022d0,orange)
    end do
   end if
   call label('Surface expression',rx+16,y+16,orange,2)
   call label('The cells receive genetic instructions for a receptor.',rx+16,y+92,ink,1)
   call label('The receptor appears on the T-cell membrane.',rx+16,y+132,ink,1)
   call label('Its target is a PRAME peptide presented by HLA.',rx+16,y+172,purple,1)
  case(3)
   call label('Simulated culture',x+14,y+10,cyan,1)
   spread=min(1d0,4*(4*f-g))
   do i=0,cells-1
    a=[.70d0*(mod(i,4)-.5d0*(min(4,cells)-1)),0d0,.48d0*(2*(i/4)-(cells/4)/2)]
    if(g>0)then
     ! Place daughters initially at their shared parent center, then separate.
     j=i/2;n=cells/2
     b=[.70d0*(mod(j,4)-.5d0*(min(4,n)-1)),0d0,.48d0*(2*(j/4)-(n/4)/2)]
     a=(1-spread)*b+spread*a
    end if
    call product_cell(a,.21d0,.true.)
   end do
   call label('Illustrative growth curve',rx+14,y+10,orange,1)
   ax=rx+52;ay=y+76;aw=rw-94;ah=h-190
   clip=[real(ax,c_double),real(ay,c_double),real(ax+aw,c_double),real(ay+ah,c_double)]
   call rectangle(ax,ay,1,ah,purple);call rectangle(ax,ay+ah,aw,1,purple)
   do i=0,g
    xx=ax+(i/3d0)*aw;yy=ay+ah-(2**i)*ah/8d0
    if(i>0)then
     call aa_line(lastx,lasty,xx,lasty,cyan,2d0,.false.,clip)
     call aa_line(xx,lasty,xx,yy,cyan,2d0,.false.,clip)
    end if
    call rectangle(nint(xx)-3,nint(yy)-3,7,7,cyan);lastx=xx;lasty=yy
   end do
   call label('8',ax-24,ay-8,purple,1);call label('0',ax-24,ay+ah-10,purple,1)
   call label('Completed generations   0 to 3',ax,ay+ah+12,purple,1)
   call label('Simulated cells: '//trim(integer_text(cells)),rx+14,y+h-45,ink,1)
  case(4)
   call label('Intravenous delivery (schematic)',x+14,y+10,cyan,1)
   a=[-.95d0,.02d0,.58d0];b=[-.95d0,.02d0,-.07d0]
   call scene_segment(a,b,.23d0,purple)
   b=[-.95d0,.02d0,-.30d0];v=[.87d0,.02d0,-.30d0]
   call scene_segment(b,v,.045d0,ink)
   call scene_segment([.5d0,.12d0,-.63d0],[1.10d0,.12d0,-.15d0],.18d0,rgba(182,116,100,255))
   call product_cell(b+(v-b)*f,.098d0,.true.)
   call label('Administered count',rx+16,y+16,orange,2)
   call label('Reported cohort maximum',rx+16,y+85,purple,1)
   call label('8.8 billion cells',rx+16,y+133,ink,2)
   call label('Total viable transduced CD8+ T cells in one patient.',rx+16,y+206,ink,1)
   call label('Maximum among 40 recipients; separate from the culture example.',rx+16,y+246,purple,1)
  case(5)
   call label('Blood sample: peripheral blood mononuclear cells',x+14,y+10,cyan,1)
   call product_cell([-.83d0,.02d0,.05d0],.39d0,.true.)
   do i=0,13
    a=[-.22d0+i*.074d0,.12d0*cos(.52d0*i),.12d0*sin(.52d0*i)]
    b=[-.22d0+(i+1)*.074d0,.12d0*cos(.52d0*(i+1)),.12d0*sin(.52d0*(i+1))]
    call scene_segment(a,b,.026d0,orange)
    call scene_segment([a(1),-a(2),-a(3)],[b(1),-b(2),-b(3)],.026d0,cyan)
   end do
   call label('Vector-specific DNA qPCR: simulated raw fluorescence',rx+14,y+10,orange,1)
   ax=rx+44;ay=y+64;aw=rw-72;ah=h-250
   clip=[real(ax,c_double),real(ay,c_double),real(ax+aw,c_double),real(ay+ah,c_double)]
   call rectangle(ax,ay,1,ah,purple);call rectangle(ax,ay+ah,aw,1,purple)
   if(product_reads>=6)then
    cut=early_read_baseline(product_assay,1)+product_assay%p%threshold;yy=ay+ah*(1-cut/4200d0)
    call aa_line(real(ax,c_double),yy,real(ax+aw,c_double),yy,orange,1d0,.true.,clip)
    call label('Threshold '//trim(real_text(cut,1)),ax+8,nint(yy)-26,orange,1)
   end if
   do i=1,product_reads
    xx=ax+(i-1)*aw/44d0;yy=ay+ah*(1-product_assay%y(i,1)/4200d0)
    if(i>1)call aa_line(lastx,lasty,xx,yy,cyan,1.8d0,.false.,clip)
    call rectangle(nint(xx)-2,nint(yy)-2,5,5,cyan);lastx=xx;lasty=yy
   end do
   call label('Cycles 1 to 45',ax,ay+ah+8,purple,1)
   if(product_assay%cq(1)>0)then
    call label('Cq '//trim(real_text(product_assay%cq(1),3))//'  |  '//trim(real_text(product_copies,1))//' copies/ug genomic DNA',rx+14,y+h-128,ink,1)
   else
    call label('Awaiting threshold crossing',rx+14,y+h-128,purple,1)
   end if
   call label('Teaching calibration: Cq = 34.4 - 3.32 log10(copies/reaction)',rx+14,y+h-88,purple,1)
   call label('Normalized to 0.100 ug input genomic DNA in this example.',rx+14,y+h-53,purple,1)
  end select
  vx=view(1);vy=view(2);vw=view(3);vh=view(4)
  scene_yaw=camera(1);scene_pitch=camera(2);scene_px=camera(3);scene_py=camera(4);scene_zoom_eff=camera(5)
  if(s==5)then
   call label('This estimate describes vector DNA in the sampled blood cells. It cannot count live T cells throughout the body or measure tumor PRAME RNA.',60,height-143,purple,1)
  else
   call label('Illustrative geometry and division timing. Culture counts, administered cells and blood DNA concentration use different units.',60,height-143,purple,1)
  end if
  play='Play';if(product_play)play='Pause';if(product_clock>=5)play='Replay'
  call button(1518,0,trim(play),60,height-92,92,36,.true.)
  call button(1519,0,'Restart',162,height-92,105,36,.true.)
  call button(1520,-1,'Previous stage',277,height-92,156,36,product_clock>0)
  call button(1520,1,'Next stage',443,height-92,132,36,product_clock<5)
  call button(1521,0,'Back to T cell',width-265,height-92,200,36,.true.)
 end subroutine
 subroutine draw_specimen_story()
  integer::i,j,k,l,lane,s,rx,ry,rw,rh,cardw,sy
  real(c_double)::clock,phase,z,basis(3),a(3),b(3),pos(3),offset,span,theta
  real(c_double)::old_camera(5)
  integer::old_view(4)
  integer(c_int32_t)::colour
  character(len=14)::action
  character(len=24),parameter::stages(4)=[character(len=24)::'Collect','Extract','Amplify','Read results']
  character(len=70),parameter::tumor(4)=[character(len=70)::'Tumor biopsy','RNA extraction and reverse transcription', &
   'qPCR for PRAME and three reference genes','Synthetic example at the assay cutoff']
  character(len=70),parameter::blood(4)=[character(len=70)::'Peripheral blood sample','Genomic DNA from mononuclear cells', &
   'qPCR for the vector-specific sequence','Measured cohort medians']
  clock=specimen_time/3d0;s=min(4,int(clock)+1);phase=clock-floor(clock)
  call label('Follow two specimens',60,160,orange,2)
  call label('Follow tumor RNA and blood DNA through separate assay pathways. Specimen geometry and motion are schematic.',60,207,purple,1)
  rx=66;ry=252;rw=width-132;rh=max(225,height-545)
  call rectangle(rx,ry,rw,rh,panel)
  old_view=[vx,vy,vw,vh];old_camera=[scene_yaw,scene_pitch,scene_px,scene_py,scene_zoom_eff]
  vx=rx;vy=ry;vw=rw;vh=rh;scene_yaw=specimen_yaw;scene_pitch=.20d0;scene_px=0;scene_py=0;scene_zoom_eff=1
  call scene_clear_depth()
  if(specimen_detail)then
   do lane=1,2
    vw=(rw-16)/2;vx=rx+(lane-1)*(vw+16)
    if(lane==2)call rectangle(vx-16,ry,16,rh,bg)
    call draw_specimen_detail(lane,s,phase)
   end do
  else
  span=rw/(rh*.44d0)*.33d0
  do lane=1,2
   z=.45d0;if(lane==2)z=-.46d0
   colour=cyan;if(lane==2)colour=orange
   a=[-span,0d0,z-.12d0];b=[span,0d0,z-.12d0]
   call scene_segment(a,b,.012d0,purple)
   do j=0,3
    basis=[span*(2d0*j/3d0-1),0d0,z-.10d0]
    select case(j)
    case(0)
     ! Collection vessel with cap, drawn from depth-tested geometric primitives.
     a=basis+[0d0,.03d0,-.07d0];b=basis+[0d0,.03d0,.14d0]
     call scene_segment(a,b,.068d0,purple)
     call scene_segment(b+[-.058d0,0d0,.024d0],b+[.058d0,0d0,.024d0],.035d0,ink)
    case(1)
     ! RNA and DNA are schematic, including a second strand only on the DNA route.
     do k=0,8
      a=basis+[-.23d0+.05d0*k,.055d0*cos(.7d0*k),.08d0*sin(.7d0*k)]
      b=basis+[-.18d0+.05d0*k,.055d0*cos(.7d0*(k+1)),.08d0*sin(.7d0*(k+1))]
      call scene_segment(a,b,.015d0,colour)
      if(lane==2)then
       call scene_segment(a,[a(1),-a(2),2*basis(3)-a(3)],.009d0,purple)
       call scene_segment([a(1),-a(2),2*basis(3)-a(3)],[b(1),-b(2),2*basis(3)-b(3)],.015d0,ink)
      end if
     end do
    case(2)
     ! A detector above the three-dimensional well rack. Show the collection path
     ! at this stage only; light in the diagram does not encode a measured signal.
     a=basis+[0d0,.22d0,.34d0];b=basis+[0d0,.22d0,.17d0]
     call scene_segment(a,b,.055d0,ink)
     if(s==3)call scene_segment(b,basis+[0d0,.05d0,.06d0],.014d0,cyan)
     do k=-1,1
      do l=0,1
       a=basis+[.105d0*k,.16d0*l,.04d0];b=a+[0d0,0d0,-.12d0]
       call scene_segment(a,b,.041d0,purple)
       call scene_sphere(a,.041d0,colour)
      end do
     end do
    case(3)
     call scene_segment(basis+[-.11d0,0d0,0d0],basis+[.11d0,0d0,0d0],.032d0,ink)
     call scene_segment(basis+[0d0,0d0,0d0],basis+[0d0,0d0,.15d0],.024d0,ink)
    end select
   end do
   offset=min(3d0,real(s-1,c_double)+phase*phase*(3d0-2d0*phase))
   pos=[span*(2d0*offset/3d0-1),-.15d0,z+.115d0+.10d0*sin(phase*acos(-1d0))]
   if(s==1)then
    call scene_sphere(pos,.086d0,colour)
    if(lane==1)then
     call scene_sphere(pos+[.083d0,.018d0,.025d0],.065d0,colour)
     call scene_sphere(pos+[.025d0,-.049d0,.061d0],.051d0,purple)
    else
     call scene_sphere(pos+[.022d0,-.070d0,.019d0],.042d0,purple)
    end if
   else if(s<=3)then
    do k=0,9
     theta=.66d0*k+phase*2d0
     a=pos+[(k-5)*.032d0,.06d0*cos(theta),.06d0*sin(theta)]
     b=pos+[(k-4)*.032d0,.06d0*cos(theta+.66d0),.06d0*sin(theta+.66d0)]
     call scene_segment(a,b,.012d0,colour)
     ! The blood route carries genomic DNA. On the RNA route its companion
     ! strand appears during reverse transcription before the optical stage.
     if(lane==2.or.s==3.or.real(k,c_double)<10d0*phase)then
      call scene_segment(a,[a(1),2*pos(2)-a(2),2*pos(3)-a(3)],.008d0,ink)
      call scene_segment([a(1),2*pos(2)-a(2),2*pos(3)-a(3)], &
       [b(1),2*pos(2)-b(2),2*pos(3)-b(3)],.012d0,purple)
     end if
    end do
   else
    call scene_sphere(pos,.052d0,ink)
   end if
  end do
  call label('Tumor',rx+14,ry+rh/4,cyan,1)
  call label('Blood',rx+14,ry+3*rh/4,orange,1)
  do i=0,3
   call label(trim(stages(i+1)),rx+int(rw*(.17d0+.22d0*i))-30,ry+rh-27,merge(ink,purple,i+1==s),1)
  end do
  end if
  vx=old_view(1);vy=old_view(2);vw=old_view(3);vh=old_view(4)
  scene_yaw=old_camera(1);scene_pitch=old_camera(2);scene_px=old_camera(3);scene_py=old_camera(4);scene_zoom_eff=old_camera(5)
  sy=ry+rh+16;cardw=(rw-16)/2
  do lane=1,2
   j=rx+(lane-1)*(cardw+16)
   call rectangle(j,sy,cardw,131,panel)
   if(lane==1)then
    call label('Tumor RNA'//trim(core_tag(core_id,core_slice)),j+12,sy+8,cyan,1)
    call button(1522,0,'Choose biopsy slice',j+cardw-179,sy+3,171,32,.true.)
    if(s<4.and.core_id>0)call label('Simulated core > RNA extract > PRAME cDNA well',j+12,sy+72,purple,1)
    call label(trim(tumor(s)),j+12,sy+39,ink,1)
    if(s==4)then
     call label('Simulated PRAME 27.25 - mean references 22.50 = 4.75 cycles',j+12,sy+70,ink,1)
     call label('Uveal melanoma screening: ~90% positive in 61 patients.',j+12,sy+98,purple,1)
    end if
   else
    call label('Blood DNA',j+12,sy+8,orange,1)
    call label(trim(blood(s)),j+12,sy+39,ink,1)
    if(s==4)then
     call label('Median peak vector copies / ug genomic DNA',j+12,sy+70,ink,1)
     call label('Nonresponders (19): 271,000   Responders (21): 329,000',j+12,sy+98,purple,1)
    end if
   end if
  end do
  call label('Tumor screening and blood persistence were measured in separate cohorts.',rx,sy+140,purple,1)
  action='Close-up';if(specimen_detail)action='Route overview'
  call button(1497,0,trim(action),width-260,157,190,40,.true.)
  call button(1498,0,'Reference images',width-456,157,182,40,.true.)
  action='Play';if(specimen_play)action='Pause';if(s==4)action='Replay'
  call button(1493,0,trim(action),rx,height-85,120,40,.true.)
  call button(1494,-1,'Previous stage',rx+135,height-85,175,40,specimen_time>0)
  call button(1494,1,'Next stage',rx+325,height-85,155,40,s<4)
  call button(1496,-1,'Orbit left',rx+500,height-85,116,40,specimen_yaw>-.24d0)
  call button(1496,1,'Orbit right',rx+622,height-85,116,40,specimen_yaw<.24d0)
  call button(1495,0,'Back to chapter',width-260,height-85,190,40,.true.)
 end subroutine
 ! Axial displacements are in the atlas coordinate system. Each position
 ! intersects stored skin triangles. The assay fixture is independent of geometry.
 pure real(c_double) function slice_offset(index)
  integer,intent(in)::index
  slice_offset=.005d0*(index-5)
 end function
 subroutine select_slice(index)
  integer,intent(in)::index
  biopsy_slice=max(1,min(9,index))
  call biopsy_section(slice_offset(biopsy_slice),0d0,.false.,section_segments,section_entry,section_left)
 end subroutine
 integer function slider_left()
  slider_left=100+(width-145)*55/100
 end function
 subroutine move_slice(gx)
  real(c_double),intent(in)::gx
  integer::next
  next=max(1,min(9,1+nint(8*(gx-slider_left())/(width-80-slider_left()))))
  if(next/=biopsy_slice)call select_slice(next)
 end subroutine
 function core_tag(id,slice) result(tag)
  integer,intent(in)::id,slice
  character(len=56)::tag
  tag=''
  if(id>0)tag=' | Core B-'//trim(integer_text(id))//' / slice '//trim(integer_text(slice))
 end function
 subroutine draw_biopsy_selector()
  integer::x,y,w,h,rx,i,j,old_view(4)
  real(c_double)::camera(5)
  logical::ready
  x=60;y=259;w=(width-145)*55/100;h=height-y-135;rx=x+w+20
  ready=core_id>0.and.biopsy_slice==core_slice
  call label('Choose a biopsy slice',60,158,orange,2)
  call label('Simulated specimen  |  thigh skin atlas  |  axial plane',60,211,ink,1)
  call rectangle(x,y,w,h,panel);call rectangle(rx,y,width-rx-60,h,panel)
  old_view=[vx,vy,vw,vh];camera=[scene_yaw,scene_pitch,scene_px,scene_py,scene_zoom_eff]
  vx=x+5;vy=y+38;vw=w-10;vh=h-87;scene_yaw=.18d0;scene_pitch=.83d0;scene_px=0;scene_py=0
  scene_zoom_eff=min(1.05d0,real(vw,c_double)/vh*.65d0)
  call scene_clear_depth()
  call draw_biopsy_cutaway(merge(1d0,.50d0,ready),slice_offset(biopsy_slice))
  vx=old_view(1);vy=old_view(2);vw=old_view(3);vh=old_view(4)
  scene_yaw=camera(1);scene_pitch=camera(2);scene_px=camera(3);scene_py=camera(4);scene_zoom_eff=camera(5)
  call label('Skin section',x+14,y+11,ink,1)
  call label('Cyan: cut edge   Gold: sampling site and path',x+14,y+h-35,ink,1)
  call label('Slice '//trim(integer_text(biopsy_slice))//' / 9',rx+16,y+14,cyan,2)
  call label('Drag the plane or use the arrow keys.',rx+16,y+55,ink,1)
  call rectangle(slider_left(),358,width-80-slider_left(),4,purple)
  do i=1,9
   j=slider_left()+nint((width-80-slider_left())*(i-1)/8d0)
   if(i==biopsy_slice)then
    call rectangle(j-5,348,11,24,cyan)
   else
    call rectangle(j-2,355,5,11,ink)
   end if
  end do
  call button(1523,-1,'Previous slice',rx+16,388,154,38,biopsy_slice>1)
  call button(1523,1,'Next slice',rx+180,388,134,38,biopsy_slice<9)
  call label('Plane offset: '//trim(real_text(slice_offset(biopsy_slice),3))//' atlas units',rx+16,452,ink,1)
  call label('Skin contour: '//trim(integer_text(section_segments))//' segments',rx+16,485,ink,1)
  call button(1524,0,'Take core',rx+16,531,125,38,section_entry>.19d0.and.section_left<.19d0)
  call button(1525,0,'Follow core',rx+153,531,140,38,ready)
  if(core_id>0)call label('Collected'//trim(core_tag(core_id,core_slice)),rx+16,596,cyan,1)
  call button(1527,0,'Compare cores ('//trim(integer_text(count(pair_ids>0)))//'/2)',width-278,159,218,40,.true.)
  call label('Slice position determines geometry. Set simulated expression in Compare cores.',60,height-102,purple,1)
  call button(1526,0,'Back to specimens',width-266,height-95,205,40,.true.)
 end subroutine
 ! Lane identity and slice are a snapshot of an explicit capture.
 logical function pair_can_store(lane)
  integer,intent(in)::lane
  pair_can_store=core_id>0.and.core_id/=pair_ids(lane).and.core_slice/=pair_slices(3-lane)
 end function
 subroutine store_pair_core(lane)
  integer,intent(in)::lane
  pair_ids(lane)=core_id;pair_slices(lane)=core_slice;pair_levels(lane)=2;pair_selected(lane)=0
 end subroutine
 subroutine pair_acquire()
  integer::k
  if(.not.allocated(pair_assay))return
  pair_assay%ncy=pair_reads
  do k=1,2
   pair_assay%npnt(k)=merge(pair_reads,0,pair_ids(k)>0)
  end do
  call calculate_cq(pair_assay,pair_upper)
 end subroutine
 subroutine refresh_pair_curves()
  integer::k,i
  real(real64)::crossing
  if(.not.allocated(pair_assay))allocate(pair_assay)
  pair_assay%nm=2;pair_assay%p%threshold=150;pair_assay%storedcq(1:2)=0
  ! Equal teaching efficiency (doubling): fourfold input shifts an ideal
  ! crossing by two cycles. Plotted Cq is derived from actual simulated reads.
  do k=1,2
   if(pair_ids(k)==0)cycle
   crossing=27.25_real64-log(pair_amount(pair_levels(k)))/log(2._real64)
   do i=1,pair_cycles
    pair_assay%x(i,k)=i;pair_assay%y(i,k)=teaching_read(i,crossing)
   end do
  end do
  call pair_acquire()
 end subroutine
 subroutine pair_plot_rect(lane,box)
  integer,intent(in)::lane
  integer,intent(out)::box(4)
  integer::w
  w=(width-140)/2;box=[105+(lane-1)*(w+20),397,w-69,height-633]
 end subroutine
 subroutine pick_pair_read(gx,gy,radius)
  real(real64),intent(in)::gx,gy,radius
  integer::k,i,box(4),nearest
  real(real64)::px,py,dist,best
  if(.not.allocated(pair_assay))return
  do k=1,2
   if(pair_ids(k)==0)cycle
   call pair_plot_rect(k,box)
   if(gx<box(1)-radius.or.gx>box(1)+box(3)+radius.or.gy<box(2)-radius.or.gy>box(2)+box(4)+radius)cycle
   nearest=0;best=radius**2
   do i=1,pair_reads
    px=box(1)+(i-1)*box(3)/real(pair_cycles-1,real64);py=box(2)+box(4)*(1-pair_assay%y(i,k)/4200d0)
    dist=(gx-px)**2+(gy-py)**2
    if(dist<=best)then
     best=dist;nearest=i
    end if
   end do
   if(nearest>0)pair_selected(k)=nearest
   return
  end do
 end subroutine
 subroutine draw_core_pair()
  integer::k,i,x,w,box(4),b,sel,oy,px,py
  real(real64)::clip(4),xx,yy,lastx,lasty,base
  character(len=84)::line
  integer(c_int32_t)::tone
  logical::available
  call label('Compare biopsy cores',60,157,orange,2)
  call label('Simulated PRAME cDNA  |  Common detector scale and threshold',60,207,ink,1)
  call button(1535,0,'Noise experiment',width-421,157,182,40,any(pair_ids>0))
  call button(1530,0,'Choose slice',width-228,157,168,40,.true.)
  w=(width-140)/2;oy=height-200
  do k=1,2
   x=60+(k-1)*(w+20);tone=cyan;if(k==2)tone=purple
   available=pair_ids(k)>0
   call rectangle(x,250,w,height-366,panel)
   line='A';if(k==2)line='B'
   if(available)then
    line=trim(line)//trim(core_tag(pair_ids(k),pair_slices(k)))
   else
    line=trim(line)//' | Awaiting a core'
   end if
   call label(trim(line),x+14,266,tone,1)
   if(pair_can_store(k))call button(1528,k,'Use B-'//trim(integer_text(core_id)),x+w-134,255,124,32,.true.)
   if(.not.available)then
    call label('Choose a different slice and take a core.',x+14,331,ink,1)
    cycle
   end if
   call label('Simulated expression (relative input)',x+14,302,ink,1)
   do i=1,3
    b=x+14+(i-1)*86
    call button(1529,k*10+i,trim(amount_text(i)),b,330,78,35,i/=pair_levels(k))
    if(i==pair_levels(k))call rectangle(b,365,78,3,tone)
   end do
   call pair_plot_rect(k,box)
   clip=[real(box(1),real64),real(box(2),real64),real(box(1)+box(3),real64),real(box(2)+box(4),real64)]
   call label('Raw fluorescence (detector units)',x+14,373,ink,1)
   call rectangle(box(1),box(2),1,box(4),ink);call rectangle(box(1),box(2)+box(4),box(3),1,ink)
   call label('4200',x+4,box(2),ink,1);call label('0',x+17,box(2)+box(4)-16,ink,1)
   call label('1',box(1),box(2)+box(4)+3,ink,1);call label('Cycle',box(1)+box(3)/2-18,box(2)+box(4)+3,ink,1)
   call label('45',box(1)+box(3)-18,box(2)+box(4)+3,ink,1)
   lastx=0;lasty=0
   do i=1,pair_reads
    xx=box(1)+(i-1)*box(3)/real(pair_cycles-1,real64);yy=box(2)+box(4)*(1-pair_assay%y(i,k)/4200d0)
    if(i>1)call aa_line(lastx,lasty,xx,yy,tone,1.8d0,.false.,clip)
    call rectangle(nint(xx)-2,nint(yy)-2,5,5,tone)
    if(pair_selected(k)==i)call rectangle(nint(xx)-4,nint(yy)-4,9,9,orange)
    if(pair_upper(k)>0.and.(i==pair_upper(k).or.i==pair_upper(k)-1))then
     px=nint(xx);py=nint(yy)
     call rectangle(px-6,py-6,13,2,ink);call rectangle(px-6,py+5,13,2,ink)
     call rectangle(px-6,py-4,2,9,ink);call rectangle(px+5,py-4,2,9,ink)
    end if
    lastx=xx;lasty=yy
   end do
   base=0
   if(pair_reads>=6)then
    base=early_read_baseline(pair_assay,k);yy=box(2)+box(4)*(1-(base+150)/4200d0)
    call aa_line(clip(1),yy,clip(3),yy,orange,1d0,.true.,clip)
    if(pair_assay%cq(k)>0)then
     px=box(1)+nint((pair_assay%cq(k)-1)*box(3)/(pair_cycles-1))
     call rectangle(px-2,nint(yy)-6,5,13,orange)
    end if
   end if
   line='Cq pending'
   if(pair_upper(k)>0)line='Cq '//trim(real_text(pair_assay%cq(k),3))//' | Boxed reads '// &
    trim(integer_text(pair_upper(k)-1))//' and '//trim(integer_text(pair_upper(k)))
   call label(trim(line)//' | Threshold: baseline + 150',x+14,oy-5,ink,1)
   sel=pair_selected(k)
   if(sel>0)then
    line='Cycle '//trim(integer_text(sel))//' | Raw '//trim(real_text(pair_assay%y(sel,k),2))
    if(pair_reads>=6)line=trim(line)//' | Net '//trim(real_text(pair_assay%y(sel,k)-base,2))
   else
    line='Select a plotted read or step through cycles.'
   end if
   call label(trim(line),x+14,oy+22,tone,1)
   call button(1534,-k,'Previous read',x+14,oy+49,144,31,sel>1)
   call button(1534,k,'Next read',x+166,oy+49,114,31,sel<pair_reads)
  end do
  call button(1531,0,'Replay reads',60,height-88,148,38,any(pair_ids>0))
  line='Play';if(pair_play)line='Pause'
  call button(1533,0,trim(line),219,height-88,96,38,any(pair_ids>0).and.pair_reads<pair_cycles)
  call button(1532,0,'Full series',327,height-88,133,38,any(pair_ids>0).and.pair_reads<pair_cycles)
  call label(trim(integer_text(pair_reads))//' / 45 cycles',480,height-81,ink,1)
 end subroutine
 subroutine noise_seed_key(key)
  integer,intent(in)::key
  integer::i,v,d
  select case(key)
  case(48:57,96:105)
   d=key-48;if(key>=96)d=key-96
   if(len_trim(noise_digits)<4)noise_digits=trim(noise_digits)//achar(48+d)
  case(8)
   i=len_trim(noise_digits);if(i>0)noise_digits(i:i)=' '
  case(13)
   v=0
   do i=1,len_trim(noise_digits)
    v=10*v+iachar(noise_digits(i:i))-48
   end do
   if(v>0)then
    noise_seed=v;noise_edit=.false.;call prepare_noise()
   end if
  case(27);noise_edit=.false.
  end select
 end subroutine
 subroutine noise_acquire()
  noise_assay%ncy=noise_reads;noise_assay%npnt(1:2)=noise_reads
  call calculate_cq(noise_assay,noise_upper)
 end subroutine
 subroutine prepare_noise()
  integer::i
  integer(c_int64_t)::state
  real(real64)::u,desired
  if(.not.allocated(noise_assay))allocate(noise_assay)
  noise_assay%nm=2;noise_assay%p%threshold=150;noise_assay%storedcq(1:2)=0
  desired=27.25_real64-log(pair_amount(pair_levels(noise_lane)))/log(2._real64)
  noise_mid=desired+log(4000._real64/150._real64-1)/log(2._real64)
  ! One local seeded uniform residual per cycle. The amplitude is an
  ! illustrative detector fluctuation. Copy the core's clean fixture verbatim.
  state=noise_seed
  do i=1,pair_cycles
   u=track_uniform(state)
   noise_assay%x(i,1:2)=i;noise_assay%y(i,1:2)=pair_assay%y(i,noise_lane)
   if(noise_on)noise_assay%y(i,2)=noise_assay%y(i,2)+30*(2*u-1)
  end do
  call noise_acquire()
 end subroutine
 subroutine draw_pair_trace(detail,x,y,w,h,assay,reads,upper,mid)
  type(therapy_run),intent(in)::assay
  integer,intent(in)::reads,upper(2)
  real(real64),intent(in)::mid
  logical,intent(in)::detail
  integer,intent(in)::x,y,w,h
  integer::ax,ay,aw,ah,first,last,k,i,cx,cy
  integer(c_int32_t)::tone
  real(real64)::top,clip(4),xx,yy,prevx,prevy,cut
  ax=x+47;ay=y+44;aw=w-67;ah=h-85
  first=1;last=45;top=4200
  if(detail)then
   first=19;last=35;top=475
  end if
  call rectangle(x,y,w,h,panel)
  if(detail)then
   call label('Threshold detail',x+14,y+11,ink,1)
  else
   call label('Full fluorescence curve',x+14,y+11,ink,1)
  end if
  call label(trim(integer_text(int(top))),x+5,ay,ink,1);call label('0',x+16,ay+ah-12,ink,1)
  call label(trim(integer_text(first)),ax,ay+ah+5,ink,1);call label('Cycle',ax+aw/2-18,ay+ah+5,ink,1)
  call label(trim(integer_text(last)),ax+aw-13,ay+ah+5,ink,1)
  call rectangle(ax,ay,1,ah,ink);call rectangle(ax,ay+ah,aw,1,ink)
  clip=[real(ax,real64),real(ay,real64),real(ax+aw,real64),real(ay+ah,real64)]
  if(.not.detail.and.mid>0)then
   yy=ay+ah*(1-2050/top);xx=ax+aw*(mid-first)/(last-first)
   call aa_line(clip(1),yy,clip(3),yy,purple,1d0,.true.,clip)
   call rectangle(nint(xx)-3,nint(yy)-3,7,7,purple)
   call label('Model midpoint: 2050',ax+6,nint(yy)-23,purple,1)
  end if
  do k=1,2
   tone=cyan;if(k==2)tone=orange
   prevx=0;prevy=0
   do i=first,min(last,reads)
    xx=ax+(i-first)*real(aw,real64)/(last-first);yy=ay+ah*(1-assay%y(i,k)/top)
    if(i>first)call aa_line(prevx,prevy,xx,yy,tone,1.5d0,k==2,clip)
    if(yy>=ay.and.yy<=ay+ah)then
     cx=nint(xx);cy=nint(yy)
     if(k==2)then
      call rectangle(cx-2,cy-2,4,4,tone)
     else
      call rectangle(cx-3,cy-1,7,3,tone)
     end if
    end if
    prevx=xx;prevy=yy
   end do
   if(detail.and.reads>=6)then
    cut=early_read_baseline(assay,k)+assay%p%threshold
    yy=ay+ah*(1-cut/top)
    call aa_line(clip(1),yy,clip(3),yy,tone,.8d0,.true.,clip)
    if(upper(k)>0)then
     xx=ax+aw*(assay%cq(k)-first)/(last-first)
     call rectangle(nint(xx)-2,nint(yy)-7,5,15,tone)
    end if
   end if
  end do
 end subroutine
 subroutine draw_noise_lab()
  integer::k,w,y,h
  character(len=100)::line
  character(len=8)::mode
  call label('Fluorescence noise experiment',60,157,orange,2)
  call button(1541,0,'Back to cores',width-241,157,181,40,.true.)
  line='Simulated'//trim(core_tag(pair_ids(noise_lane),pair_slices(noise_lane)))//' | PRAME input '//trim(amount_text(pair_levels(noise_lane)))
  call label(trim(line),60,209,ink,1)
  call button(1536,1,'Core A',60,246,86,36,pair_ids(1)>0.and.noise_lane/=1)
  call button(1536,2,'Core B',154,246,86,36,pair_ids(2)>0.and.noise_lane/=2)
  call button(1537,-1,'Seed -',262,246,90,36,noise_seed>1)
  line='Seed '//trim(integer_text(noise_seed))
  if(noise_edit)line='Type '//trim(noise_digits)//'_'
  call button(1537,0,trim(line),360,246,131,36,.true.)
  call button(1537,1,'Seed +',499,246,90,36,noise_seed<9999)
  mode='off';if(noise_on)mode='on'
  call button(1538,0,'Noise '//trim(mode),612,246,128,36,.true.)
  if(noise_edit)then
   call label('Type seed 1-9999; Enter applies, Esc cancels.',60,301,ink,1)
  else
   call label('Clean',60,301,cyan,1)
   call label('Seeded trace',157,301,orange,1)
   call label('Uniform fluctuation up to 30 detector units per read.',295,301,ink,1)
  end if
  w=(width-140)/2;y=339;h=height-y-220
  call draw_pair_trace(.false.,60,y,w,h,noise_assay,noise_reads,noise_upper,noise_mid)
  call draw_pair_trace(.true.,80+w,y,w,h,noise_assay,noise_reads,noise_upper,noise_mid)
  do k=1,2
   line='Clean';if(k==2)line='Seeded'
   if(noise_reads>=6)then
    line=trim(line)//' threshold '//trim(real_text(early_read_baseline(noise_assay,k)+150,2))
   else
    line=trim(line)//' threshold pending'
   end if
   if(noise_upper(k)>0)then
    line=trim(line)//' | Cq '//trim(real_text(noise_assay%cq(k),3))//' cycles'
   else
    line=trim(line)//' | Cq pending'
   end if
   call label(trim(line),60+(k-1)*(w+20),height-197,merge(cyan,orange,k==1),1)
  end do
  line='Cq shift pending'
  if(all(noise_upper>0))line='Cq shift (seeded - clean): '//trim(real_text(noise_assay%cq(2)-noise_assay%cq(1),3))//' cycles'
  call label(trim(line),60,height-157,ink,1)
  call label('Half dynamic range: cycle '//trim(real_text(noise_mid,3))//' at 2050 units',80+w,height-157,purple,1)
  call button(1539,0,'Replay seed',60,height-91,147,38,.true.)
  mode='Play';if(noise_play)mode='Pause'
  call button(1542,0,trim(mode),220,height-91,97,38,noise_reads<pair_cycles)
  call button(1540,0,'Full series',330,height-91,124,38,noise_reads<pair_cycles)
  call label(trim(integer_text(noise_reads))//' / 45 reads',472,height-84,ink,1)
 end subroutine
 ! Controlled teaching comparison. Both arms share the same 1x PRAME model;
 ! no temperature/chemistry coupling is inferred. The optical gain scales
 ! signal above the fixed dark background. Noise is added at the detector.
 subroutine prepare_investigation()
  integer::i
  integer(c_int64_t)::state
  real(real64)::u,healthy
  if(.not.allocated(fault_pair))allocate(fault_pair)
  invest_tau=.30d0;invest_gain=1;invest_noise=0
  select case(investigation)
  case(1);invest_tau=.90d0
  case(2);invest_gain=.50d0
  case(3);invest_noise=30
  end select
  invest_tube(1)=tube_segment(95d0,95d0,-3d0,35d0/6d0,.30d0)
  invest_tube(2)=tube_segment(95d0,95d0,-3d0,35d0/6d0,invest_tau)
  fault_pair%nm=2;fault_pair%storedcq(:2)=0;fault_pair%p%threshold=150
  state=42
  do i=1,pair_cycles
   u=track_uniform(state);healthy=teaching_read(i,27.25d0)
   fault_pair%x(i,1:2)=i;fault_pair%y(i,1)=healthy
   fault_pair%y(i,2)=50d0+invest_gain*(healthy-50d0)+invest_noise*(2*u-1)
   if(investigation==0.or.investigation==1)fault_pair%y(i,2)=healthy
  end do
  call investigation_acquire()
 end subroutine
 subroutine export_investigation()
  character(len=16),parameter::slugs(0:3)=[character(len=16)::'healthy','slow-cooling','dim-led','detector-noise']
  character(len=16),parameter::names(1)=[character(len=16)::'rdml_data.xml']
  character(len=440)::note
  integer::offsets(1),sizes(1)
  integer(c_int64_t)::crcs(1)
  ! Export the exact acquired native arrays. The pair is an independent
  ! teaching fixture: no workspace-run metadata, identifiers or clock inputs.
  fault_pair%serial=12800+investigation;fault_pair%target(1:2)='PRAME';fault_pair%p%genes(1)='PRAME'
  fault_pair%sample(1)='SIM-healthy-comparator';fault_pair%sample(2)='SIM-test-'//trim(slugs(investigation))
  note='CATRINA simulated matched 1x PRAME samples; detector units; case='//trim(slugs(investigation))// &
   '. Reaction 1: healthy comparator. Reaction 2: test arm. Each has 45 acquired reads. Cq is linearly interpolated at '// &
   'mean fluorescence of cycles 2-6 plus 150 units. '
  select case(investigation)
  case(0);note=trim(note)//' Both arms use the healthy model.'
  case(1);note=trim(note)//' Tube time constant 0.30 vs 0.90 s; the model has no thermal coupling to fluorescence.'
  case(2);note=trim(note)//' Test LED gain 0.50 on signal above a 50-unit background.'
  case(3);note=trim(note)//' Test detector noise uniform within +/-30 units; deterministic seed 42.'
  end select
  call therapy_write_rdml(fault_pair,trim(note))
  output_size=0;call zip_entry(names(1),offsets(1),crcs(1),sizes(1))
  call zip_directory(names,offsets,crcs,sizes,1)
  call set_name('catrina-'//trim(slugs(investigation))//'.rdml')
 end subroutine
 subroutine investigation_acquire()
  fault_pair%ncy=invest_reads;fault_pair%npnt(1:2)=invest_reads
  call calculate_cq(fault_pair,invest_upper)
 end subroutine
 subroutine draw_fault_evidence(x,y,w,h,kind)
  integer,intent(in)::x,y,w,h,kind
  integer::i,k,t,l,r,top,bottom,px,py
  integer(c_int32_t)::tone
  real(real64)::v,dt,tau,oldx,oldy,xx,yy,clip(4)
  character(len=72)::line
  l=x+15;r=x+w-16;top=y+60;bottom=y+h-7
  call rectangle(x,y,w,h,panel)
  clip=[real(l,real64),real(top,real64),real(r,real64),real(bottom,real64)]
  select case(kind)
  case(1)
   call label('Thermal | cooling from 95 to 60 C',l,y+5,ink,1)
   line='Tube at block 77.5 C: '//trim(real_text(invest_tube(1),2))//' / '//trim(real_text(invest_tube(2),2))//' C'
   call label(trim(line),l,y+33,ink,1)
   do k=1,2
    tau=.30d0;tone=cyan;if(k==2)then
     tau=invest_tau;tone=orange
    end if
    oldx=0;oldy=0
    do i=0,30
     dt=(35d0/3)*i/30;v=tube_segment(95d0,95d0,-3d0,dt,tau)
     xx=l+(r-l)*i/30d0;yy=bottom-(bottom-top)*(v-60)/35
     if(i>0)call aa_line(oldx,oldy,xx,yy,tone,1.3d0,k==2,clip)
     if(i==15)call rectangle(nint(xx)-2,nint(yy)-2,5,5,tone)
     oldx=xx;oldy=yy
    end do
   end do
  case(2)
   call label('Optical | relative LED output',l,y+5,ink,1)
   call label('1.00x / '//trim(real_text(invest_gain,2))//'x | background 50 units',l,y+33,ink,1)
   py=(top+bottom)/2
   call rectangle(l,py-5,r-l,3,cyan);call rectangle(l,py+3,nint((r-l)*invest_gain),3,orange)
  case(3)
   call label('Electrical | detector residual',l,y+5,ink,1)
   call label('Noise bound: 0 / '//trim(integer_text(nint(invest_noise)))//' units | seed 42',l,y+33,ink,1)
   py=(top+bottom)/2;call rectangle(l,py,r-l,2,cyan)
   oldx=0;oldy=0
   do t=1,invest_reads
    xx=l+(r-l)*(t-1)/44d0
    v=fault_pair%y(t,2)-(50d0+invest_gain*(fault_pair%y(t,1)-50d0))
    yy=py-(bottom-top)*v/65d0
    if(t>1)call aa_line(oldx,oldy,xx,yy,orange,1.3d0,.true.,clip)
    px=nint(xx);call rectangle(px-1,nint(yy)-1,3,3,orange)
    oldx=xx;oldy=yy
   end do
  end select
 end subroutine
 subroutine draw_investigation()
  integer::i,side,y,h,eh,gx,gw
  character(len=160)::line
  character(len=20),parameter::name(0:3)=[character(len=20)::'Healthy control','Slow cooling','Dim LED','Detector noise']
  character(len=100),parameter::note(0:3)=[character(len=100):: &
   'Control: compare two copies of the same simulated sample.', &
   'Only tube lag changes. The model has no fitted temperature-to-fluorescence response.', &
   'Only the light-dependent signal is halved; detector background stays at 50 units.', &
   'Only detector noise changes. Seed 42 reproduces every added fluctuation.']
  call label('Investigate an instrument fault',60,157,orange,2)
  call button(1552,0,'Export RDML',width-562,157,148,40,invest_reads==pair_cycles)
  call button(1553,0,'Replay MISSY analysis',width-402,157,205,40,.true.)
  call button(1549,0,'Back',width-185,157,125,40,.true.)
  call label('Matched 1x PRAME samples  |  Simulated instrument and detector evidence',60,208,ink,1)
  do i=0,3
   call button(1545,i,trim(name(i)),60+i*170,242,160,40,investigation/=i)
  end do
  call label('Healthy',60,300,cyan,1);call label('Test arm',154,300,orange,1)
  call label(trim(note(investigation)),264,300,ink,1)
  y=335;h=height-500;side=(width-140)*42/100;eh=(h-14)/3
  do i=1,3
   call draw_fault_evidence(60,y+(i-1)*(eh+7),side,eh,i)
  end do
  gx=80+side;gw=width-gx-60
  call draw_pair_trace(invest_zoom,gx,y,gw,h,fault_pair,invest_reads,invest_upper,0d0)
  line='Cq pending'
  if(invest_upper(1)>0)line='Healthy Cq '//trim(real_text(fault_pair%cq(1),3))
  if(invest_upper(2)>0)line=trim(line)//' | Test Cq '//trim(real_text(fault_pair%cq(2),3))
  if(all(invest_upper>0))line=trim(line)//' | Shift '//trim(real_text(fault_pair%cq(2)-fault_pair%cq(1),3))//' cycles'
  call label(trim(line),60,height-147,ink,1)
  if(invest_reads>0)then
   line='Raw read '//trim(integer_text(invest_reads))//': '//trim(real_text(fault_pair%y(invest_reads,1),2))//' / '// &
    trim(real_text(fault_pair%y(invest_reads,2),2))//' detector units'
   call label(trim(line),gx,height-147,ink,1)
  end if
  call button(1546,0,'Replay',60,height-91,99,38,.true.)
  line='Play';if(invest_play)line='Pause'
  call button(1548,0,trim(line),166,height-91,96,38,invest_reads<pair_cycles)
  call button(1550,0,'One read',270,height-91,110,38,invest_reads<pair_cycles)
  call button(1547,0,'Full series',387,height-91,120,38,invest_reads<pair_cycles)
  line='Threshold detail';if(invest_zoom)line='Full curve'
  call button(1551,0,trim(line),516,height-91,172,38,.true.)
  call label(trim(integer_text(invest_reads))//' / 45 reads',703,height-83,ink,1)
 end subroutine
 ! Direct linked selection uses exactly the simulated arrays that export_investigation writes to RDML.
 real(c_double) function native_inspect_cycle(run,well,cy) result(reading) bind(c)
  integer(c_int),value::run,well,cy
  reading=-1
  if(run<0.or.run>3.or.well<1.or.well>2.or.cy<1.or.cy>pair_cycles)return
  investigation=run;invest_reads=pair_cycles;invest_play=.false.
  call prepare_investigation()
  call start_well_demo()
  comparison_run=run;well_core=0;well_slice=0;well_demo%p%cycles=pair_cycles
  well_demo%x(1:pair_cycles,1:2)=fault_pair%x(1:pair_cycles,1:2)
  well_demo%y(1:pair_cycles,1:2)=fault_pair%y(1:pair_cycles,1:2)
  well_demo%ncy=pair_cycles;well_demo%npnt(1:2)=pair_cycles
  well_reads=pair_cycles;well_play=.false.;point_lane=well;point_cycle=cy
  point_clock=0;point_play=.true.;page=122;dirty=.true.
  reading=well_demo%y(cy,well)
 end function
 subroutine start_well_demo()
  integer::i,j
  real(c_double)::ramp,desired
  comparison_run=-1;well_core=core_id;well_slice=core_slice
  well_demo%p=tp
  well_demo%p%threshold=150d0
  well_demo%nm=2;well_demo%storedcq(1:2)=0
  ! Read-only educational fixtures in detector units. Each series represents a
  ! different well and specimen. The ordinary CATRINA Cq routine reads both.
  do j=1,2
   desired=27.25d0;if(j==2)desired=24.5d0
   do i=1,tp%cycles
    well_demo%x(i,j)=i
    well_demo%y(i,j)=teaching_read(i,desired)
   end do
  end do
  ramp=abs(tp%den_c-tp%ann_c)/max(.01d0,tp%ramp_c_s)
  well_edges(0)=0;well_edges(1)=tp%den_s;well_edges(2)=well_edges(1)+ramp
  well_edges(3)=well_edges(2)+tp%ann_s;well_edges(4)=well_edges(3)+ramp
  well_total=(tp%cycles-1)*well_edges(4)+well_edges(3)
  well_elapsed=0;well_play=.true.;well_reads=-1
 end subroutine
 subroutine well_position(cycle,stage,reads,f,setpoint)
  integer,intent(out)::cycle,stage,reads
  real(c_double),intent(out)::f,setpoint
  real(c_double)::within
  cycle=min(well_demo%p%cycles,1+int((well_elapsed+1d-9)/well_edges(4)))
  within=well_elapsed-(cycle-1)*well_edges(4)
  stage=1
  do while(stage<4)
   if(within<well_edges(stage)-1d-8)exit
   stage=stage+1
  end do
  reads=cycle-1
  if(within>=well_edges(3)-1d-8.or.well_elapsed>=well_total)reads=cycle
  if(well_elapsed>=well_total)stage=3
  f=max(0d0,min(1d0,(within-well_edges(stage-1))/max(1d-9,well_edges(stage)-well_edges(stage-1))))
  select case(stage)
  case(1);setpoint=well_demo%p%den_c
  case(2);setpoint=well_demo%p%den_c+(well_demo%p%ann_c-well_demo%p%den_c)*f
  case(3);setpoint=well_demo%p%ann_c
  case default;setpoint=well_demo%p%ann_c+(well_demo%p%den_c-well_demo%p%ann_c)*f
  end select
 end subroutine
 ! Visual topology after R2 native_theatre (scene_optics and Peltier assembly).
 ! The hardware shows commanded ramp direction and acquisition order only.
 ! Optical intensity, TEC duty and detector voltage are not calibrated by this scene.
 subroutine well_hardware_state(stage,reads,direction,age)
  integer,intent(in)::stage,reads
  integer,intent(out)::direction
  real(c_double),intent(out)::age
  direction=0
  if(stage==2)direction=nint(sign(1d0,well_demo%p%ann_c-well_demo%p%den_c))
  if(stage==4)direction=nint(sign(1d0,well_demo%p%den_c-well_demo%p%ann_c))
  age=-1d0
  if(reads>0)age=max(0d0,well_elapsed-((reads-1)*well_edges(4)+well_edges(3)))/(.14d0*well_edges(4))
  ! At the terminal hold the timeline stops; place the final marker at its chart point.
  if(reads==well_demo%p%cycles.and.well_elapsed>=well_total)age=1d0
 end subroutine
 subroutine well_hardware(stage,reads,f,tone,sx,sy,age,transfer_age)
  real(c_double),optional,intent(in)::transfer_age
  integer,intent(in)::stage,reads
  integer(c_int32_t),intent(in)::tone
  real(c_double),intent(in)::f
  real(c_double),intent(out)::sx,sy,age
  real(c_double)::a(3),b(3),det(3),depth_at_detector,t,xcoord
  integer::i,direction
  integer(c_int32_t)::thermal
  call well_hardware_state(stage,reads,direction,age)
  if(present(transfer_age))age=transfer_age
  thermal=purple
  if(direction>0)thermal=orange
  if(direction<0)thermal=cyan
  ! Cutaway at one side of the well: sample block, paired TEC legs, copper spreader, sink fins.
  do i=0,4
   xcoord=-1.85d0+.13d0*i
   call scene_segment([xcoord,.10d0,-.55d0],[xcoord,.10d0,-.81d0],.035d0,purple)
  end do
  a=[-1.94d0,.10d0,-.54d0];b=[-1.24d0,.10d0,-.54d0];call scene_segment(a,b,.055d0,orange)
  do i=0,1
   xcoord=-1.78d0+.35d0*i
   a=[xcoord,.10d0,-.49d0];b=[xcoord,.10d0,-.20d0]
   call scene_segment(a,b,.075d0,thermal)
   if(direction/=0)then
    t=modulo(3d0*f,1d0);if(direction<0)t=1d0-t
    call scene_sphere(a+(b-a)*t,.085d0,ink)
   end if
  end do
  a=[-1.96d0,.10d0,-.17d0];b=[-1.19d0,.10d0,-.17d0];call scene_segment(a,b,.074d0,ink)
  call scene_segment(b,[-.82d0,.10d0,-.49d0],.028d0,thermal)
  ! R2 top illumination and side collection: LED, excitation filter, sample,
  ! emission filter, receiver. Pulses describe the sampling window only.
  a=[.75d0,.02d0,.76d0];b=[.56d0,.02d0,.55d0];det=[1.65d0,0d0,.22d0]
  call scene_sphere(a,.093d0,purple)
  call scene_segment(b+[-.12d0,0d0,.04d0],b+[.12d0,0d0,-.04d0],.042d0,cyan)
  call scene_segment([1.23d0,0d0,.08d0],[1.23d0,0d0,.36d0],.040d0,tone)
  call scene_segment(det-[0d0,0d0,.11d0],det+[0d0,0d0,.11d0],.080d0,purple)
  if(.not.present(transfer_age).and.stage==3.and.f>=.78d0.and.f<1d0)then
   t=(f-.78d0)/.22d0;b=[.14d0,0d0,.20d0]
   call scene_segment(a,b,.013d0,cyan);call scene_segment(b,det,.012d0,tone)
   if(t<.5d0)then
    call scene_sphere(a+(b-a)*2*t,.062d0,cyan)
   else
    call scene_sphere(b+(det-b)*(2*t-1),.065d0,tone)
   end if
  end if
  if(age>=0.and.age<=1)call scene_sphere(det,.11d0,tone)
  call scene_project(det,sx,sy,depth_at_detector)
 end subroutine
 subroutine well_molecule(stage,f,tone,acquired)
  integer,intent(in)::stage
  real(c_double),intent(in)::f
  integer(c_int32_t),intent(in)::tone
  logical,intent(in)::acquired
  integer::i
  real(c_double)::spread,progress,theta,v(3),u(3),q(3),r(3)
   spread=.33d0;progress=0
   select case(stage)
   case(1);spread=.33d0*f
   case(2);spread=.33d0
   case(3);progress=max(0d0,(f-.18d0)/.82d0)
   case(4);progress=1
   end select
   if(acquired)progress=1
   do i=0,23
    theta=.48d0*i+.25d0*f
    v=[(i-12)*.074d0,.14d0*cos(theta),.14d0*sin(theta)+spread]
    u=[(i-11)*.074d0,.14d0*cos(theta+.48d0),.14d0*sin(theta+.48d0)+spread]
    q=[v(1),-v(2),-v(3)];r=[u(1),-u(2),-u(3)]
    call scene_segment(v,u,.032d0,tone);call scene_segment(q,r,.032d0,purple)
    if(stage==1.and.i>=24*f)call scene_segment(v,q,.010d0,ink)
    if(stage>=3.and.real(i,c_double)<24*progress)then
     call scene_segment(v+[0d0,-.05d0,-.10d0],u+[0d0,-.05d0,-.10d0],.024d0,ink)
     call scene_segment(v,v+[0d0,-.05d0,-.10d0],.008d0,orange)
    end if
    if(stage>=3.and.real(23-i,c_double)<24*progress)then
     call scene_segment(q+[0d0,.05d0,.10d0],r+[0d0,.05d0,.10d0],.024d0,ink)
     call scene_segment(q,q+[0d0,.05d0,.10d0],.008d0,orange)
    end if
   end do
   if(stage==3)then
    v=[(.074d0*24*progress)-.88d0,-.09d0,.21d0]
    call scene_sphere(v,.084d0,orange)
    call scene_sphere(-v,.084d0,orange)
    if(f<.18d0)then
     q=[-.93d0,-.08d0,.84d0-.39d0*f/.18d0]
     call scene_segment(q,q+[.21d0,0d0,-.02d0],.025d0,ink)
     call scene_segment(-q,-q+[-.21d0,0d0,.02d0],.025d0,ink)
    end if
   end if
 end subroutine
 ! Schematic base topology adapted from Mol*, nucleotide-ring-mesh.ts, revision
 ! 894700ede48044fff71ea85df1fca6f852aee52b (MIT; copyright Mol* contributors).
 ! Coordinates are original teaching geometry. No assay sequence or atomic coordinates are used.
 pure subroutine base_pair_state(stage,f,parent,daughter,opening,progress)
  integer,intent(in)::stage
  real(c_double),intent(in)::f
  logical,intent(out)::parent(2),daughter(2,2)
  real(c_double),intent(out)::opening(2),progress
  real(c_double),parameter::position(2)=[.27d0,.73d0]
  integer::i
  progress=0;parent=.false.;daughter=.false.;opening=1
  if(stage==1)then
   do i=1,2
    opening(i)=min(1d0,max(0d0,(f-position(i)+.12d0)/.24d0))
    parent(i)=opening(i)<.15d0
   end do
  else if(stage>=3)then
   progress=min(1d0,max(0d0,(f-.18d0)/.82d0));if(stage==4)progress=1
   daughter(:,1)=progress>=position
   daughter(:,2)=progress>=1d0-position
  end if
 end subroutine
 subroutine ring_face(vertices,n,tone,skip)
  integer,intent(in)::n,skip
  real(c_double),intent(in)::vertices(3,6)
  integer(c_int32_t),intent(in)::tone
  real(c_double)::center(3),tri(3,3),u(3),v(3),lift(3)
  integer::i,k
  center=sum(vertices(:,1:n),dim=2)/n;lift=[0d0,-.023d0,0d0]
  do i=1,n
   k=mod(i,n)+1;u=vertices(:,i);v=vertices(:,k)
   tri(:,1)=center+lift;tri(:,2)=u+lift;tri(:,3)=v+lift;call scene_triangle(tri,tone,.false.)
   tri(:,1)=center-lift;tri(:,2)=v-lift;tri(:,3)=u-lift;call scene_triangle(tri,tone,.false.)
   if(i/=skip)then
    tri(:,1)=u-lift;tri(:,2)=v-lift;tri(:,3)=v+lift;call scene_triangle(tri,tone,.false.)
    tri(:,1)=u-lift;tri(:,2)=v+lift;tri(:,3)=u+lift;call scene_triangle(tri,tone,.false.)
   end if
   call scene_segment(u+lift,v+lift,.009d0,ink)
  end do
 end subroutine
 subroutine schematic_base(x,z,backbone_z,base)
  real(c_double),intent(in)::x,z,backbone_z
  character,intent(in)::base
  integer(c_int32_t)::tone
  real(c_double),parameter::r=.115d0,pi=acos(-1d0)
  real(c_double)::hex(3,6),pent(3,6),theta,attach(3),edge(3)
  logical::purine
  integer::i
  purine=base=='A'.or.base=='G'
  select case(base)
  case('A');tone=cyan
  case('T');tone=orange
  case('G');tone=purple
  case default;tone=rgba(138,209,154,255)
  end select
  do i=1,6
   theta=(30+60*(i-1))*pi/180
   hex(:,i)=[x+r*cos(theta),0d0,z+r*sin(theta)]
  end do
  call ring_face(hex,6,tone,merge(3,0,purine))
  attach=hex(:,1)
  if(purine)then
   ! Shared C4-C5 edge. Walk the pentagon outwards through N7, C8 and N9.
   pent=0;pent(:,1:2)=hex(:,3:4)
   do i=3,5
    theta=(-90-72*(i-2))*pi/180
    edge=[r*cos(theta),0d0,r*sin(theta)];pent(:,i)=pent(:,i-1)+edge
   end do
   call ring_face(pent,5,tone,1)
   attach=pent(:,5)
  end if
  call scene_segment(attach,[attach(1),.065d0,backbone_z],.018d0,tone)
 end subroutine
 subroutine base_contacts(x,z1,z2,n)
  real(c_double),intent(in)::x,z1,z2
  integer,intent(in)::n
  real(c_double)::bx,a,b,direction
  integer::i,j
  direction=sign(1d0,z2-z1);a=z1+.10d0*direction;b=z2-.10d0*direction
  do i=1,n
   bx=x+.045d0*(i-(n+1)*.5d0)
   do j=0,2
    call scene_segment([bx,-.033d0,a+(b-a)*j/3],[bx,-.033d0,a+(b-a)*(j+.60d0)/3],.008d0,ink)
   end do
  end do
 end subroutine
 subroutine draw_ring_replay(stage,f)
  integer,intent(in)::stage
  real(c_double),intent(in)::f
  character,parameter::upper_base(2)=['A','G'],lower_base(2)=['T','C']
  logical::parent(2),daughter(2,2)
  real(c_double)::opening(2),progress,z,back,child_z,x,z1,z2,grow_x
  integer::i,j
  call base_pair_state(stage,f,parent,daughter,opening,progress)
  do i=1,2
   x=-.40d0+.82d0*(i-1);z=.23d0+.32d0*opening(i);back=z+.18d0
   do j=-1,1,2
    call scene_segment([x-.40d0,.065d0,j*back],[x+.40d0,.065d0,j*back],.030d0,merge(cyan,purple,j==1))
   end do
   if(i==2)then
    z1=.41d0+.32d0*opening(1);z2=back
    call scene_segment([0d0,.065d0,z1],[.02d0,.065d0,z2],.03d0,cyan)
    call scene_segment([0d0,.065d0,-z1],[.02d0,.065d0,-z2],.03d0,purple)
   end if
   call schematic_base(x,z,back,upper_base(i))
   call schematic_base(x,-z,-back,lower_base(i))
   if(parent(i))call base_contacts(x,z,-z,i+1)
   child_z=z-.35d0
   if(daughter(i,1))then
    call schematic_base(x,child_z,child_z-.14d0,lower_base(i))
    call base_contacts(x,z,child_z,i+1)
   end if
   if(daughter(i,2))then
    call schematic_base(x,-child_z,-child_z+.14d0,upper_base(i))
    call base_contacts(x,-z,-child_z,i+1)
   end if
  end do
  if(stage>=3)then
   grow_x=-.83d0+1.66d0*progress
   ! Short orange primer ends are retained as the daughters extend in opposing directions.
   call scene_segment([-.96d0,.065d0,.06d0],[-.83d0,.065d0,.06d0],.035d0,orange)
   call scene_segment([.96d0,.065d0,-.06d0],[.83d0,.065d0,-.06d0],.035d0,orange)
   call scene_segment([-.84d0,.065d0,.06d0],[grow_x,.065d0,.06d0],.024d0,orange)
   call scene_segment([.84d0,.065d0,-.06d0],[-grow_x,.065d0,-.06d0],.024d0,orange)
   if(stage==3)then
    call scene_sphere([grow_x,.065d0,.06d0],.045d0,orange)
    call scene_sphere([-grow_x,.065d0,-.06d0],.045d0,orange)
   end if
  end if
 end subroutine
 subroutine pick_well_point(gx,gy,radius)
  real(c_double),intent(in)::gx,gy,radius
  real(c_double)::dist,best
  integer::i,j,lane,cycle
  lane=0;cycle=0;best=radius**2
  do j=1,2
   do i=1,well_reads
    dist=(gx-well_point_x(i,j))**2+(gy-well_point_y(i,j))**2
    if(dist<=best)then
     best=dist;cycle=i;lane=j
    end if
   end do
  end do
  if(lane==0)return
  point_cycle=cycle;point_lane=lane;point_clock=0;point_play=.true.;page=122
 end subroutine
 real(c_double) function point_end()
  point_end=well_edges(3)+.14d0*well_edges(4)
 end function
 subroutine point_position(stage,f,temp_c)
  integer,intent(out)::stage
  real(c_double),intent(out)::f,temp_c
  real(c_double)::a,b,t
  stage=1
  do while(stage<4)
   if(point_clock<well_edges(stage))exit
   stage=stage+1
  end do
  a=well_edges(stage-1);b=well_edges(stage);if(stage==4)b=point_end()
  f=max(0d0,min(1d0,(point_clock-a)/max(1d-9,b-a)))
  temp_c=well_demo%p%ann_c
  if(stage==1)temp_c=well_demo%p%den_c
  if(stage==2)temp_c=well_demo%p%den_c+f*(well_demo%p%ann_c-well_demo%p%den_c)
  if(stage==4.and.point_cycle<well_demo%p%cycles)then
   t=min(1d0,(point_clock-a)/max(1d-9,well_edges(4)-a))
   temp_c=temp_c+t*(well_demo%p%den_c-temp_c)
  end if
 end subroutine
 ! Analytic solution over an affine block command: dTtube/dt=(Tblock-Ttube)/tau.
 ! R2 circuit's nominal tau is 0.30 s. Here the block tracks the program
 ! ideally; the initial tube is equilibrated at denaturation for this replay.
 pure real(real64) function tube_segment(initial,block,slope,seconds,tau_override)
  real(real64),intent(in)::initial,block,slope,seconds
  real(real64),intent(in),optional::tau_override
  real(real64)::tau
  tau=.30_real64;if(present(tau_override))tau=tau_override
  tube_segment=block+slope*(seconds-tau)+(initial-block+slope*tau)*exp(-seconds/tau)
 end function
 subroutine read_hardware_state(stage,f,tube,cue,local)
  integer,intent(in)::stage
  real(real64),intent(in)::f
  real(real64),intent(out)::tube,local
  integer,intent(out)::cue
  real(real64)::den,ann,ramp,cooling,hold,up,elapsed,progress,tau
  den=well_demo%p%den_c;ann=well_demo%p%ann_c;ramp=well_edges(2)-well_edges(1)
  cooling=(ann-den)/max(1d-9,ramp);hold=well_edges(3)-well_edges(2)
  tau=.30_real64
  if(comparison_run==1.and.point_lane==2)tau=invest_tau
  tube=den
  if(stage>=2)tube=tube_segment(tube,den,cooling,min(ramp,max(0d0,point_clock-well_edges(1))),tau)
  if(stage>=3)tube=tube_segment(tube,ann,0d0,min(hold,max(0d0,point_clock-well_edges(2))),tau)
  if(stage==4)then
   up=-cooling;if(point_cycle==well_demo%p%cycles)up=0
   elapsed=max(0d0,point_clock-well_edges(3))
   tube=tube_segment(tube,ann,up,merge(min(elapsed,ramp),elapsed,abs(up)>1d-12),tau)
   if(elapsed>ramp.and.abs(up)>1d-12)tube=tube_segment(tube,den,0d0,elapsed-ramp,tau)
  end if
  cue=0;local=0
  if(stage==3.and.f>=.78d0)then
   progress=max(0d0,min(6d0,(f-.78d0)*6d0/.22d0));cue=min(6,1+int(progress))
   local=progress-(cue-1)
  else if(stage==4)then
   cue=7;local=f
  end if
 end subroutine
 subroutine next_hardware_cue()
  integer::i
  real(real64)::targets(11),r,h
  r=well_edges(2)-well_edges(1);h=well_edges(3)-well_edges(2)
  targets(1)=well_edges(1)+.5d0*r
  targets(2)=well_edges(2)+min(.3d0,.2d0*h)
  do i=1,6
   targets(i+2)=well_edges(2)+h*(.78d0+(i-.5d0)*.22d0/6d0)
  end do
  targets(9)=well_edges(3);targets(10)=well_edges(3)+.5d0*(point_end()-well_edges(3))
  targets(11)=point_end()
  do i=1,11
   if(targets(i)>point_clock+1d-8)then
    point_clock=targets(i);exit
   end if
  end do
  point_play=.false.
 end subroutine
 subroutine read_electronics(cue,f,tone,sx,sy)
  integer,intent(in)::cue
  real(real64),intent(in)::f
  integer(c_int32_t),intent(in)::tone
  real(real64),intent(out)::sx,sy
  real(real64),parameter::led(3)=[.75d0,.02d0,.76d0],sample(3)=[.14d0,0d0,.20d0],lens(3)=[.94d0,0d0,.22d0], &
   filt(3)=[1.23d0,0d0,.22d0],diode(3)=[1.65d0,0d0,.22d0],tia(3)=[1.68d0,0d0,-.17d0],adc(3)=[1.67d0,0d0,-.61d0]
  real(real64)::a(3),b(3),p(3),q(3),z,theta,angle
  integer::i
  do i=0,11
   theta=i*acos(-1d0)/6;angle=(i+1)*acos(-1d0)/6
   p=lens+[0d0,.13d0*cos(theta),.13d0*sin(theta)]
   q=lens+[0d0,.13d0*cos(angle),.13d0*sin(angle)]
   call scene_segment(p,q,.013d0,cyan)
  end do
  call scene_segment(diode,tia,.018d0,purple)
  call scene_segment(tia,adc,.018d0,purple)
  p=tia+[-.12d0,0d0,.07d0];q=tia+[.12d0,0d0,.07d0]
  call scene_segment(p,q,.025d0,purple);call scene_segment(q,tia+[0d0,0d0,-.10d0],.025d0,purple)
  call scene_segment(tia+[0d0,0d0,-.10d0],p,.025d0,purple)
  call scene_segment(adc+[-.12d0,0d0,0d0],adc+[.12d0,0d0,0d0],.075d0,purple)
  do i=-1,1
   call scene_segment(adc+[i*.08d0,0d0,-.04d0],adc+[i*.08d0,0d0,-.14d0],.013d0,ink)
  end do
  select case(cue)
  case(1);a=led;b=sample
  case(2);a=sample;b=lens
  case(3);a=lens;b=filt
  case(4);a=filt;b=diode
  case(5);a=diode;b=tia
  case(6);a=tia;b=adc
  case default;a=adc;b=adc
  end select
  if(cue>=1.and.cue<=6)then
   call scene_segment(a,b,.024d0,merge(cyan,tone,cue==1))
   call scene_sphere(a+f*(b-a),.071d0,ink)
  else if(cue==7)then
   call scene_sphere(adc,.086d0,orange)
  end if
  call scene_project(adc,sx,sy,z)
 end subroutine
 subroutine draw_read_console(x,y,w,block,tube,cue,f)
  integer,intent(in)::x,y,w,cue
  real(real64),intent(in)::block,tube,f
  integer::i,j,bw,bx,centre,marker,cy
  integer(c_int32_t)::tone
  real(real64)::gap,mark
  character(len=12),parameter::names(7)=[character(len=12)::'LED','Collection','Filter','Photodiode','TIA + gain','ADC','Latch']
  character(len=64),parameter::explain(0:7)=[character(len=64):: &
   'Read window closed. Block and tube exchange heat.', &
   'LED excitation passes through the excitation filter to the well.', &
   'The side lens collects a fraction of the emitted light.', &
   'The emission filter passes the signal band to the photodiode.', &
   'Collected light drives a small photodiode current.', &
   'Feedback converts current to voltage (10 Mohm / 10 pF); gain.', &
   'The input filter feeds the 12-bit ADC sampling window.', &
   'ADC latched. One stored simulated reading moves to the chart.']
  call rectangle(x,y,w,118,bg)
  call label('Ideal block '//trim(real_text(block,2))//' C   Model tube '//trim(real_text(tube,2))//' C   Lag 0.30 s',x+8,y+5,ink,1)
  gap=tube-block
  ! Centred indicator is the signed tube-minus-block difference, scaled to
  ! one nominal ramp lag at full deflection. Warm tube (right): heat to block.
  centre=x+w-64;cy=y+17
  call rectangle(centre-45,cy,91,2,purple);call rectangle(centre-1,cy-4,3,10,ink)
  mark=max(-1d0,min(1d0,gap/max(.03d0,.30d0*well_demo%p%ramp_c_s)))
  marker=centre+nint(44*mark);tone=orange;if(gap<0)tone=cyan
  call rectangle(marker-3,cy-4,7,10,tone)
  call label(trim(explain(cue)),x+8,y+31,ink,1)
  bw=(w-16)/7
  do i=1,7
   bx=x+8+(i-1)*bw;tone=purple
   if(cue==i)tone=orange
   call rectangle(bx,y+61,bw-4,28,panel)
   call label(trim(names(i)),bx+4,y+65,merge(ink,purple,cue==i),1)
   call rectangle(bx,y+91,bw-4,2,tone)
   if(cue==i)then
    if(i==7)then
     call rectangle(bx,y+89,bw-4,5,tone)
    else
     j=bx+nint((bw-9)*f)
     call rectangle(j,y+87,5,10,cyan)
    end if
   end if
  end do
  call label('Illustrative signal path | Replay uses the original detector reading.',x+8,y+96,purple,1)
 end subroutine
 subroutine draw_well_point()
  integer::stage,mode,view(4),x,y,w,h,rx,ry,rw,rh,ax,ay,aw,ah,i,cue
  real(c_double)::f,temp_c,age,sx,sy,ex,ey,tx,ty,px,py,clip(4),camera(5),pulse,base,tube,cue_f
  integer(c_int32_t)::tone
  character(len=24)::specimen,step
  character(len=8)::action
  call point_position(stage,f,temp_c)
  call read_hardware_state(stage,f,tube,cue,cue_f)
  specimen='Tumor / PRAME cDNA';tone=cyan
  if(point_lane==2)then
   specimen='Blood / vector DNA';tone=orange
  end if
  if(comparison_run>=0)then
   specimen='Well 1 / PRAME reference'
   if(point_lane==2)specimen='Well 2 / PRAME test'
  end if
  select case(stage)
  case(1);step='Template separation'
  case(2);step='Cooling ramp'
  case(3);step='Anneal and extend'
  case(4);step='Detector to chart'
  end select
  call label('Replay one detector read',60,158,orange,2)
  call label(trim(specimen)//'   |   Cycle '//trim(integer_text(point_cycle))//'   |   '//trim(step)// &
   '   |   Programmed setpoint '//trim(real_text(temp_c,1))//' C',60,208,ink,1)
  if(point_lane==1.and.well_core>0)then
   call label('Simulated specimen'//trim(core_tag(well_core,well_slice))//'  >  RNA extract  >  PRAME cDNA  >  selected detector read',60,239,purple,1)
  else
   call label('R2 instrument schematic. This replay uses the acquired point from the CATRINA simulated series.',60,239,purple,1)
  end if
  x=60;y=280;w=(width-150)*2/3;h=height-y-150
  rx=x+w+20;ry=y;rw=width-rx-60;rh=h
  call rectangle(x,y,w,h,panel);call rectangle(rx,ry,rw,rh,panel)
  call label('Peltier and sample block  /  reaction  /  side detector',x+12,y+8,ink,1)
  call label('Left pair:',x+12,y+32,ink,1)
  call label('Adenine',x+74,y+32,cyan,1)
  call label('Thymine',x+144,y+32,orange,1)
  call label('Right pair:',x+235,y+32,ink,1)
  call label('Guanine',x+310,y+32,purple,1)
  call label('Cytosine',x+384,y+32,rgba(138,209,154,255),1)
  camera=[scene_yaw,scene_pitch,scene_px,scene_py,scene_zoom_eff];view=[vx,vy,vw,vh]
  vx=x;vy=y+51;vw=w;vh=h-201;scene_yaw=.11d0;scene_pitch=.20d0;scene_px=0;scene_py=0
  scene_zoom_eff=min(1.10d0,real(vw,c_double)/vh*.52d0);call scene_clear_depth()
  mode=stage;pulse=-1d0
  if(stage==4)pulse=f
  call draw_ring_replay(mode,f)
  if(stage==4.and.point_cycle==well_demo%p%cycles)mode=3
  call well_hardware(mode,point_cycle,merge(1d0,f,stage==4.and.mode==3),tone,sx,sy,age,pulse)
  call read_electronics(cue,cue_f,tone,sx,sy)
  vx=view(1);vy=view(2);vw=view(3);vh=view(4)
  scene_yaw=camera(1);scene_pitch=camera(2);scene_px=camera(3);scene_py=camera(4);scene_zoom_eff=camera(5)
  call draw_read_console(x+12,y+h-147,w-24,temp_c,tube,cue,cue_f)
  call label('Simulated base motion | A-T: 2 contacts | G-C: 3 contacts',x+12,y+h-23,purple,1)
  call label('Simulated detector units',rx+12,ry+8,tone,1)
  call label('Selected cycle '//trim(integer_text(point_cycle))//' / '//trim(integer_text(well_demo%p%cycles)),rx+12,ry+38,ink,1)
  ax=rx+28;aw=rw-54;ay=ry+95;ah=rh-210
  clip=[real(ax,c_double),real(ay,c_double),real(ax+aw,c_double),real(ay+ah,c_double)]
  call rectangle(ax,ay,1,ah,purple);call rectangle(ax,ay+ah,aw+1,1,purple)
  call label('4200',ax,ay-23,purple,1)
  px=0;py=0;ex=0;ey=0
  do i=1,point_cycle
   ex=ax+(i-1)*real(aw,c_double)/(well_demo%p%cycles-1);ey=ay+ah*(1-well_demo%y(i,point_lane)/4200d0)
   if(i<point_cycle.or.stage==4)then
    if(i>1)call aa_line(px,py,ex,ey,tone,1.8d0,.false.,clip)
    call rectangle(nint(ex)-2,nint(ey)-2,5,5,tone)
   end if
   px=ex;py=ey
  end do
  call label('1',ax,ay+ah+5,purple,1);call label('Cycle',ax+aw/2-18,ay+ah+5,purple,1)
  call label(trim(integer_text(well_demo%p%cycles)),ax+aw-15,ay+ah+5,purple,1)
  if(stage==4)then
   tx=sx+f*(ex-sx);ty=sy+f*(ey-sy)
   call aa_line(sx,sy,ex,ey,tone,.8d0,.true.,[real(x,c_double),real(y,c_double),real(rx+rw,c_double),real(ay+ah+2,c_double)])
   call rectangle(nint(tx)-4,nint(ty)-4,9,9,ink)
   call label('Raw read '//trim(integer_text(point_cycle))//' = '//trim(real_text(well_demo%y(point_cycle,point_lane),4)),rx+12,ry+rh-81,ink,1)
   ! Display the baseline-subtraction operation (FPK-PCR V13-13, Analysis.R:394).
   ! The estimator is CATRINA's existing fixed window; no kinetic fit is imported.
   if(point_cycle>=6)then
    base=early_read_baseline(well_demo,point_lane)
    call label('Baseline (reads 2-6) = '//trim(real_text(base,4)),rx+12,ry+rh-55,purple,1)
    call label('Net = raw - baseline = '//trim(real_text(well_demo%y(point_cycle,point_lane)-base,4)),rx+12,ry+rh-29,tone,1)
   else
    call label('Baseline available after read 6',rx+12,ry+rh-55,purple,1)
   end if
  else
   call label('Awaiting end of extension',rx+12,ry+rh-54,purple,1)
  end if
  action='Play';if(point_play)action='Pause'
  call button(1507,0,'Replay cycle',60,height-92,138,36,.true.)
  call button(1509,0,trim(action),210,height-92,90,36,point_clock<point_end())
  call button(1510,0,'Next phase',312,height-92,140,36,point_clock<point_end())
  call button(1543,0,'Step hardware',465,height-92,158,36,point_clock<point_end())
  call button(1508,0,'Back to both wells',width-265,height-92,200,36,.true.)
 end subroutine
 subroutine draw_inside_well()
  integer::cycle,stage,reads,i,j,x,y,w,h,top,graph_y,graph_h,ax,ay,aw,ah,px,py
  real(c_double)::f,temp_c,clip(4),base,cut,x1,y1,x2,y2,age,sx,sy,tx,ty
  real(c_double)::camera(5)
  integer::view(4)
  integer(c_int32_t)::tone
  character(len=8)::action
  character(len=22),parameter::phases(4)=[character(len=22)::'Denaturation hold','Cooling ramp','Anneal and extend','Return ramp']
  character(len=130)::readout
  call well_position(cycle,stage,reads,f,temp_c)
  if(well_reads/=reads)then
   well_demo%ncy=reads;well_demo%npnt(1:2)=reads;call calculate_cq(well_demo);well_reads=reads
  end if
  call label('Inside the well',60,158,orange,2)
  call label('Cycle '//trim(integer_text(cycle))//' / '//trim(integer_text(well_demo%p%cycles))//'   '//trim(phases(stage))// &
   '   |   Programmed setpoint '//trim(real_text(temp_c,1))//' C   |   '//trim(integer_text(reads))//' reads per well',60,202,ink,1)
  call label('R2 schematic: TEC at left; top LED, side filter and detector. Chart: one CATRINA simulated read per extension.',60,231,purple,1)
  top=269;w=(width-146)/2;h=(height-443)/2;graph_y=top+h+12;graph_h=height-graph_y-125
  camera=[scene_yaw,scene_pitch,scene_px,scene_py,scene_zoom_eff];view=[vx,vy,vw,vh]
  vx=60;vy=top;vw=w;vh=h;scene_yaw=.11d0;scene_pitch=.20d0;scene_px=0;scene_py=0
  scene_zoom_eff=min(1.05d0,real(w,c_double)/h*.70d0);call scene_clear_depth()
  do j=1,2
   x=60+(j-1)*(w+26);vx=x;tone=cyan;if(j==2)tone=orange
   call rectangle(x,top,w,h,panel)
   if(j==1)call label('TUMOR  |  PRAME cDNA'//trim(core_tag(well_core,well_slice)),x+12,top+6,cyan,1)
   if(j==2)call label('BLOOD  |  vector DNA',x+12,top+6,orange,1)
   call well_molecule(stage,f,tone,reads==cycle)
   call well_hardware(stage,reads,f,tone,sx,sy,age)
   if(reads==cycle)then
    call label('Read '//trim(integer_text(reads))//' = '//trim(real_text(well_demo%y(reads,j),2))//' detector units',x+12,top+h-32,tone,1)
   else if(stage==3)then
    if(f<.18d0)then
     call label('Primer annealing (schematic)',x+12,top+h-32,ink,1)
    else
     call label('Complementary strand synthesis (schematic)',x+12,top+h-32,ink,1)
    end if
   else if(stage==1)then
    call label('Template strands separate',x+12,top+h-32,ink,1)
   else
    call label('Well follows programmed ramp',x+12,top+h-32,ink,1)
   end if
   call rectangle(x,graph_y,w,graph_h,panel)
   call label('Simulated fluorescence  |  Select a point to replay its read',x+12,graph_y+4,ink,1)
   ax=x+55;ay=graph_y+33;aw=w-90;ah=graph_h-126
   clip=[real(ax,c_double),real(ay,c_double),real(ax+aw,c_double),real(ay+ah,c_double)]
   call rectangle(ax,ay,1,ah,purple);call rectangle(ax,ay+ah,aw,1,purple)
   call label('4200',x+8,ay-8,purple,1);call label('0',x+28,ay+ah-10,purple,1)
   do i=1,reads
    x2=ax+(i-1)*real(aw,c_double)/(well_demo%p%cycles-1)
    y2=ay+ah*(1-well_demo%y(i,j)/4200d0)
    well_point_x(i,j)=x2;well_point_y(i,j)=y2
    if(i>1)call aa_line(x1,y1,x2,y2,tone,1.8d0,.false.,clip)
    call rectangle(nint(x2)-2,nint(y2)-2,4,4,tone)
    x1=x2;y1=y2
   end do
   if(age>=0.and.age<=1.and.reads>0)then
    ! Link directly to the point just drawn; this moving marker does not append another observation.
    tx=sx+age*(x1-sx);ty=sy+age*(y1-sy)
    call aa_line(sx,sy,x1,y1,tone,.85d0,.true.,[real(x,c_double),real(top,c_double),real(x+w,c_double),real(ay+ah+2,c_double)])
    call rectangle(nint(tx)-3,nint(ty)-3,7,7,ink)
    call rectangle(nint(x1)-3,nint(y1)-3,7,7,tone)
   end if
   if(reads>=6)then
    base=early_read_baseline(well_demo,j);cut=base+well_demo%p%threshold;y2=ay+ah*(1-cut/4200d0)
    call aa_line(real(ax,c_double),y2,real(ax+aw,c_double),y2,orange,1d0,.true.,clip)
    call label('Threshold '//trim(real_text(cut,1)),ax+8,nint(y2)-25,orange,1)
   end if
   if(well_demo%cq(j)>0)then
    px=ax+nint((well_demo%cq(j)-1)*aw/(well_demo%p%cycles-1));py=nint(y2)
    call rectangle(px-3,py-6,7,13,ink)
    readout='Cq '//trim(real_text(well_demo%cq(j),3))//' cycles; interpolated between reads '// &
     trim(integer_text(int(well_demo%cq(j))))//' and '//trim(integer_text(ceiling(well_demo%cq(j))))
   else
    readout='Cq pending'
    if(reads==well_demo%p%cycles)readout='Threshold not crossed'
   end if
   call label('1',ax,ay+ah+2,purple,1);call label('Cycle',ax+aw/2-20,ay+ah+2,purple,1)
   call label(trim(integer_text(well_demo%p%cycles)),ax+aw-18,ay+ah+2,purple,1)
   call label(trim(readout),x+12,graph_y+graph_h-59,ink,1)
   if(j==1)call label('Synthetic target crossing; patient-level fluorescence unavailable.',x+12,graph_y+graph_h-32,purple,1)
   if(j==2)call label('Measured median peaks (copies/ug gDNA): nonresp. 271,000 | resp. 329,000',x+12,graph_y+graph_h-32,orange,1)
  end do
  vx=view(1);vy=view(2);vw=view(3);vh=view(4)
  scene_yaw=camera(1);scene_pitch=camera(2);scene_px=camera(3);scene_py=camera(4);scene_zoom_eff=camera(5)
  action='Play';if(well_play)action='Pause';if(well_elapsed>=well_total)action='Replay'
  y=height-92
  call button(1500,0,trim(action),60,y,98,36,.true.)
  call button(1501,-1,'Cycle -',166,y,90,36,cycle>1)
  call button(1501,1,'Cycle +',264,y,90,36,cycle<well_demo%p%cycles)
  call button(1502,0,'Next phase',362,y,114,36,well_elapsed<well_total)
  call button(1503,0,'Inspect Cq',484,y,120,36,.true.)
  call button(1505,0,'Full series',612,y,120,36,.true.)
  call button(1506,0,'Read +',740,y,86,36,reads<well_demo%p%cycles)
  call button(1504,0,'Back to specimens',width-265,y,198,36,.true.)
 end subroutine
 subroutine draw_specimen_detail(lane,stage,f)
  integer,intent(in)::lane,stage
  real(c_double),intent(in)::f
  real(c_double)::a(3),b(3),c(3),d(3),t,u,angle,peak(2),dx,mirror(3,3),key(3),bead(3)
  integer::i,j,k,bx,by,bw
  integer(c_int32_t)::tone,excitation,emission_col
  character(len=62)::caption
  tone=cyan;if(lane==2)tone=orange
  scene_zoom_eff=min(1.05d0,real(vw,c_double)/vh*.65d0)
  angle=specimen_yaw+.25d0*f
  select case(stage)
  case(1)
   if(lane==1)then
    if(f<.70d0)then
     call draw_biopsy_cutaway(min(1d0,f/.70d0),slice_offset(merge(core_slice,5,core_id>0)))
     call label('Atlas section | cyan contour | gold biopsy path',vx+14,vy+vh-30,ink,1)
     return
    end if
    caption='Biopsy core with tissue cells'
    do j=0,3
     do i=0,9
      t=.7d0*i+j+angle
      a=[(i-4.5d0)*.20d0,.27d0*cos(t),.27d0*sin(t)+.055d0*i-.18d0]
      call scene_sphere(a,.17d0,cyan)
      call scene_sphere(a+[.045d0,-.116d0,.045d0],.080d0,purple)
     end do
    end do
   else
    caption='Peripheral blood and a mononuclear cell'
    do j=0,1
     do i=0,4
      t=.9d0*i+3d0*j+angle
      a=[(i-2)*.44d0+f*.08d0,.38d0*cos(t),(.45d0-.9d0*j)+.14d0*sin(t)]
      call scene_segment(a- [.075d0,0d0,.015d0],a+[.075d0,0d0,.015d0],.085d0,orange)
     end do
    end do
    a=[-.12d0+.19d0*f,-.2d0,0d0]
    call scene_sphere_mode(a,.32d0,cyan,1);call scene_sphere(a+[.04d0,-.04d0,.02d0],.21d0,purple)
   end if
  case(2)
   caption='RNA template and growing complementary DNA'
   if(lane==2)caption='Genomic DNA template'
   do i=0,29
    t=.38d0*i+angle;u=t+.38d0
    a=[(i-15)*.070d0,.22d0*cos(t),.22d0*sin(t)]
    b=[(i-14)*.070d0,.22d0*cos(u),.22d0*sin(u)]
    call scene_segment(a,b,.034d0,tone)
    c=[a(1),-a(2),-a(3)];d=[b(1),-b(2),-b(3)]
    if(lane==2.or.i<=int(f*29))then
     call scene_segment(c,d,.034d0,purple);call scene_segment(a,c,.013d0,ink)
    else
     call scene_segment(a,.65d0*a+.35d0*c,.013d0,ink)
    end if
   end do
  case(3)
   caption='Excitation, dichroic and return to detector'
   scene_pitch=.32d0;scene_yaw=specimen_yaw+.28d0
   do i=-2,2
    do j=-1,1
     a=[.30d0*i,.28d0*j,-.29d0];b=a+[0d0,0d0,-.30d0]
     call scene_segment(a,b,.104d0,purple)
     call scene_sphere(a,.093d0,tone)
    end do
   end do
   do i=0,29
    t=i*2d0*acos(-1d0)/30d0;u=(i+1)*2d0*acos(-1d0)/30d0
    a=[.22d0*cos(t),.22d0*sin(t),.29d0];b=[.22d0*cos(u),.22d0*sin(u),.29d0]
    call scene_segment(a,b,.028d0,ink)
    if(mod(i,5)==0)call scene_segment([0d0,0d0,-.26d0],a,.008d0,cyan)
   end do
   ! Original schematic of the illumination and return routes in Fang et al.
   ! Fig. 3A/B. Illustrative colours; this is not the trial instrument.
   excitation=rgba(90,147,250,255);emission_col=rgba(111,222,140,255)
   if(lane==2)then
    excitation=rgba(247,219,113,255);emission_col=orange
   end if
   a=[-.98d0,0d0,.53d0];key=[0d0,0d0,.53d0];b=[0d0,0d0,-.26d0];c=[.91d0,-.10d0,.53d0]
   call scene_segment(a- [.09d0,0d0,0d0],a,.078d0,ink)
   call scene_segment(c,c+[.12d0,0d0,0d0],.098d0,purple)
   call scene_segment(a,key,.013d0,excitation);call scene_segment(key,b,.013d0,excitation)
   d=key+[.036d0,-.06d0,0d0]
   call scene_segment(b,d,.011d0,emission_col);call scene_segment(d,c,.011d0,emission_col)
   mirror(:,1)=key+[-.098d0,-.12d0,.098d0];mirror(:,2)=key+[.098d0,-.12d0,-.098d0]
   mirror(:,3)=key+[.098d0,.12d0,-.098d0];call scene_fill(mirror,cyan,1)
   mirror(:,2)=mirror(:,3);mirror(:,3)=key+[-.098d0,.12d0,.098d0];call scene_fill(mirror,cyan,1)
   t=modulo(2*f,1d0)*4
   if(t<1d0)then
    bead=a+(key-a)*t
   else if(t<2d0)then
    bead=key+(b-key)*(t-1)
   else if(t<3d0)then
    bead=b+(d-b)*(t-2)
   else
    bead=d+(c-d)*(t-3)
   end if
   call scene_sphere(bead,.04d0,merge(excitation,emission_col,t<2))
   call label('Illustrative excitation and emission paths',vx+14,vy+30,purple,1)
  case(4)
   bx=vx+28;by=vy+vh/2;bw=vw-56
   if(lane==1)then
    caption='Uveal melanoma screening: approximately 90% positive'
    call rectangle(bx,by,bw,18,purple);call rectangle(bx,by,nint(bw*.9d0),18,cyan)
    call label('0%',bx,by+22,ink,1);call label('100%',bx+bw-46,by+22,ink,1)
    call label('61 patients screened',bx,by-32,ink,1)
   else
    caption='Observed median peak vector copies / ug genomic DNA'
    peak=[271000d0,329000d0]
    do k=1,2
     j=by+(k-1)*50-24
     call rectangle(bx,j,bw,4,purple)
     dx=peak(k)/400000d0
     call rectangle(bx+nint(bw*dx)-4,j-6,9,16,orange)
     if(k==1)call label('Nonresponders: 271,000',bx,j-26,ink,1)
     if(k==2)call label('Responders: 329,000',bx,j-26,ink,1)
    end do
    call label('0',bx,by+45,ink,1);call label('400,000',bx+bw-65,by+45,ink,1)
   end if
  end select
  if(lane==1)call label('TUMOR',vx+14,vy+6,cyan,1)
  if(lane==2)call label('BLOOD',vx+14,vy+6,orange,1)
  call label(trim(caption),vx+14,vy+vh-30,ink,1)
 end subroutine
 ! r7: the nine chapters of the narrated explanation. Each one is recreated live by the
 ! application - it sets the level, the zoom and the scenario, and runs the virtual assay.
 function chapter_seconds(k) result(n)
  integer,intent(in)::k
  integer::n
  integer,parameter::secs(9)=[21,89,94,150,147,145,144,94,195]
  n=secs(max(1,min(9,k)))
 end function
 function mmss(sec) result(t)
  integer,intent(in)::sec
  character(len=10)::t
  character(len=2)::ss
  write(ss,'(i2.2)')mod(sec,60)
  t=trim(integer_text(sec/60))//':'//ss
 end function
 function chapter_tab(k) result(t)
  integer,intent(in)::k
  character(len=18)::t
  character(len=18),parameter::tabs(9)=[character(len=18):: &
   'What this is','Genes & RNA','Why PRAME','RT-qPCR','The Cq value', &
   'References','Controls','Tracking','What it cannot']
  t=tabs(max(1,min(9,k)))
 end function
 function chapter_title(k) result(t)
  integer,intent(in)::k
  character(len=60)::t
  character(len=60),parameter::ts(9)=[character(len=60):: &
   'What MISSY CATRINA is, and what it is not', &
   'Genes, DNA and RNA: what the assay actually measures', &
   'Why PRAME matters for T cell therapy', &
   'How RT-qPCR measures RNA', &
   'The Cq value, with examples', &
   'Reference genes and normalisation', &
   'Controls, and what can go wrong', &
   'Tracking the engineered T cells', &
   'What the simulation cannot establish']
  t=ts(max(1,min(9,k)))
 end function
 function chapter_line(k,n) result(t)
  integer,intent(in)::k,n
  character(len=130)::t
  character(len=130),parameter::a(9)=[character(len=130):: &
   'A teaching and research-QC tool. These lessons use synthetic data; they do not establish clinical eligibility.', &
   'Most nucleated cells carry the PRAME gene. RT-qPCR estimates how much PRAME RNA is present, through cDNA.', &
   'PRAME occurs in many tumours and some normal tissues, notably testis. Expression is not tumour-specific.', &
   'RT makes cDNA. Probe-based qPCR records fluorescence once per cycle; these curves come from the virtual assay engine.', &
   'Cq is the interpolated threshold crossing. At factor 2 per cycle, a three-cycle shift corresponds to about eightfold input.', &
   'RPLP0, OAZ1 and RPL37A are candidate references - the panel of the published PRAME assay.', &
   'NTC, extraction blank, positive and no-RT controls decide whether a result can be trusted at all.', &
   'After infusion the cells are followed as lentiviral Psi vector copies per microgram of genomic DNA.', &
   'A high PRAME RNA level does not prove the tumour presents the peptide, or that a T cell can kill it.']
  character(len=130),parameter::b(9)=[character(len=130):: &
   'Two linked levels: the atlas body in metres and the cell and synapse in micrometres. Zoom moves between them.', &
   'The receptor never sees the gene or the RNA. It sees a peptide on HLA at the cell surface.', &
   'An expression difference alone does not establish that a therapy is safe.', &
   'The 95 / 60 / 72 C protocol here is illustrative; many probe assays anneal and extend near 60 C.', &
   'That holds only if both reactions are near 100% efficient and the RT step recovered equally.', &
   'DeltaCq = target minus mean reference Cq. The trial-specific 4.75 criterion is not a validated CATRINA eligibility rule.', &
   'NTC amplification triggers review/failure. No-RT signal may reflect DNA, carry-over or nonspecific amplification.', &
   'The reported 40-copy/ug limit belongs to the study assay. These synthetic curves do not validate CATRINA sensitivity.', &
   'RNA abundance is the first link in a chain: protein, peptide, HLA type, receptor, and response.']
  t=a(max(1,min(9,k)))
  if(n==2)t=b(max(1,min(9,k)))
 end function
 ! r7: applies a chapter - level, zoom and scenario - so the story shows it rather than narrating it
 subroutine apply_chapter(k)
  integer,intent(in)::k
  integer,parameter::stg(9)=[1,2,3,5,5,6,6,1,3]
  integer,parameter::dep(9)=[0,160,760,820,820,700,700,0,760]
  call finish_story_acquisition()
  story_selected=0;story_hover=0;story_frame_valid=.false.
  lesson_molecule=.false.;scene_play=.true.;scene_drag=.false.
  story_chapter=max(1,min(9,k))
  story_stage=stg(story_chapter);depth_target=dep(story_chapter)
  scene_time=0
  ! ask the host for this chapter's narration; it stops whatever was playing first
  audio_chapter=story_chapter;request=8
  story_rt_remaining=0;lesson_return=.false.
  if(story_chapter>=4.and.story_chapter<=8)call prepare_lesson(story_chapter)
 end subroutine
 ! r13: quantitative lessons use active/filed assay measurements, never particle positions.
 subroutine finish_story_acquisition()
  integer::guard
  if(.not.active.or.story_serial<=0)return
  if(tr%serial/=story_serial)return
  guard=0
  do while(active.and.guard<100)
   call therapy_tick(10000d0);guard=guard+1
  end do
  if(.not.active.and.story_chapter>=4.and.story_chapter<=8)then
   lesson_serial(story_chapter)=chosen;lesson_reveal=45
  end if
 end subroutine
 subroutine prepare_lesson(k)
  integer,intent(in)::k
  type(therapy_profile)::saved
  integer::w,g,j,si
  real(c_double)::desired,mid,v
  lesson_note='';story_serial=0;lesson_reveal=0;lesson_ms=0;lesson_play=.true.
  if(lesson_serial(k)>0.and.lesson_serial(k)<=hn)then
   story_serial=lesson_serial(k);lesson_reveal=hist(story_serial)%ncy;return
  end if
  if(active.or.hn>=th)then
   if(hn>=th.and..not.active)capacity_notice=.true.
   lesson_note='No lesson created: an acquisition is active or the eight-run history is full. Export first.';return
  end if
  saved=tp
  if(k==8)then
   call start_literature_demo(6)
   if(active)tr%p%speed=600
  else
   tp=therapy_profile();call choose_profile(1)
   tp%samples=2;tp%targetcq=20;tp%refcq=21;tp%efficiency=2;tp%rt_yield=1
   tp%seed=13000+k;tp%batches=1;tp%speed=600;tp%cycles=45
   tp%scodes(1)='A-'//trim(heritage_name(13000,1))
   tp%scodes(2)='B-'//trim(heritage_name(13000,2))
   tp%scodes(3)='C-'//trim(heritage_name(13000,3))
   if(k==4.or.k==7)tp%samples=1
   if(k==6)tp%samples=3
   if(k==7)tp%fault=4
   left_runs=0;call start_therapy()
   if(active.and.(k==5.or.k==6))then
    ! Explicit synthetic input contrast: A target/ref 20/21; B 23/21 (ch5),
    ! B 23/24 (ch6 common input shift), C 23/21. Independent replicate offsets.
    do w=1,tr%nm
     if(tr%role(w)/=0)cycle
     si=tr%si(w);g=gene_index(tr,tr%target(w));desired=21
     if(g==1)desired=20+3*min(1,si-1)
     if(k==6.and.si==2.and.g>1)desired=24
     desired=desired+.08d0*(tr%repn(w)-2)
     mid=desired+log(4000d0/tp%threshold-1d0)/log(tp%efficiency)
     do j=1,45
      v=max(-700d0,min(700d0,log(tp%efficiency)*(j-mid)))
      tr%y(j,w)=50+4000/(1+exp(-v))+.2d0*noise()
     end do
    end do
   end if
   if(active)tr%source='SYNTHETIC CATRINA chapter '//trim(integer_text(k))//'; assumed Cq inputs, E=2; molecular animation independent; not patient data'
  end if
  if(active)story_serial=tr%serial
  tp=saved
 end subroutine
 subroutine lesson_trace(r,s,role,g,vals,avg,n)
  type(therapy_run),intent(in)::r
  integer,intent(in)::s,role,g
  real(c_double),intent(out)::vals(45),avg
  integer,intent(out)::n
  integer::w,ncq
  real(c_double)::base
  vals=0;avg=0;n=0;ncq=0
  do w=1,r%nm
   if(r%role(w)/=role.or.gene_index(r,r%target(w))/=g)cycle
   if(role==0.and.r%si(w)/=s)cycle
   base=early_read_baseline(r,w)
   if(lesson_reveal>=6)vals=vals+r%y(1:45,w)-base
   n=n+1
   if(r%cq(w)>0)then
    avg=avg+r%cq(w);ncq=ncq+1
   end if
  end do
  if(n>0)vals=vals/n
  if(ncq>0)avg=avg/ncq
 end subroutine
 function lesson_cq(v) result(t)
  real(c_double),intent(in)::v
  character(len=16)::t
  t='pending'
  if(v>0.and.lesson_reveal>=ceiling(v))t=trim(real_text(v,2))
  if(v<=0.and.lesson_reveal==45)t='undetected'
 end function
 subroutine draw_lesson_plot()
  if(active.and.tr%serial==story_serial)then
   call draw_lesson_data(tr)
  else if(story_serial>0.and.story_serial<=hn)then
   call draw_lesson_data(hist(story_serial))
  else
   call label(trim(lesson_note),350,200,orange,1)
  end if
 end subroutine
 subroutine draw_lesson_data(r)
  type(therapy_run),intent(in)::r
  integer::g,s,n,total,ty
  real(c_double)::a,b,sdv,d(3),ref
  character(len=100)::txt
  txt='Filed virtual run'
  if(r%virtual==0)txt='Imported run'
  if(active.and.r%serial==tr%serial)txt='Live virtual acquisition'
  call label(trim(txt)//' '//trim(integer_text(r%ncy))//' / '//trim(integer_text(r%p%cycles))//' cycles',350,157,ink,1)
  call label('Baseline-corrected fluorescence (arbitrary units)',width-640,157,purple,1)
  ! r16: the chapters carry the same assay legend as the results page, so every curve is named.
  ! It sits under the zoom row, which mode 1 draws at y=183.
  call chart_legend_box(r,398,212,width-900)
  call interactive_graph(r,390,252,width-675,max(150,height-657),1)
  if(story_chapter==6.and.r%ncy==45)then
   do s=1,3
    call group_stats(r,s,1,a,sdv,n,total);ref=0
    do g=2,4
     call group_stats(r,s,g,b,sdv,n,total);ref=ref+b/3
    end do
    d(s)=a-ref
   end do
   txt='2^-ddCq: A=1  B='//trim(real_text(2d0**(-(d(2)-d(1))),2))//'  C='//trim(real_text(2d0**(-(d(3)-d(1))),3))
  else
   txt='All individual reactions; click legend names to hide/show. Wheel zoom; drag pan.'
   if(story_projection)txt='Individual simulated reactions'
  end if
  call label(trim(txt),390,height-340,cyan,1)
  ty=height-309
  call button(1150,0,'New run',350,ty,100,32,.not.active.and.hn<th)
  call button(1151,0,'Pause/resume',460,ty,150,32,.true.)
  call button(1152,0,'Compute to 45',620,ty,145,32,active)
  call button(1153,0,'Explore',775,ty,90,32,.not.active)
  call button(1154,0,'QC',875,ty,60,32,.not.active)
  call button(1155,0,'RDMLt',945,ty,95,32,.not.active)
 end subroutine
 ! r7: scale bars that stay on screen and follow the zoom, in metric steps.
 ! Reference magnitudes are equal distances per decade. The small pointer
 ! denotes the displayed bar length, not an object's diameter. If a mixed
 ! or schematic view has no such length the reference remains unmarked.
 subroutine draw_size_ladder(x,y,span_nm)
  integer,intent(in)::x,y
  real(real64),intent(in)::span_nm
  integer,parameter::spacing_px=52
  character(len=6),parameter::tick_name(5)=[character(len=6)::'1 nm','10 nm','100 nm','1 um','10 um']
  integer::i,xx,row
  row=y+23
  call label('Scale reference (log)',x,y,purple,1)
  call rectangle(x,row,4*spacing_px+1,1,purple)
  do i=0,4
   xx=x+i*spacing_px
   call rectangle(xx,row-3,1,7,purple)
   call label(trim(tick_name(i+1)),xx-text_px(trim(tick_name(i+1)),1)/2,row+5,ink,1)
  end do
  if(span_nm>=1._real64.and.span_nm<=10000._real64)then
   xx=x+nint(spacing_px*log10(span_nm))
   call rectangle(xx-3,row-4,7,9,orange)
  end if
 end subroutine
 subroutine scale_note(text,xr,y)
  character(len=*),intent(in)::text
  integer,intent(in)::xr,y
  call label(text,xr-text_px(text,1),y,ink,1)
 end subroutine
 subroutine body_scale_bar(xr,y)
  integer,intent(in)::xr,y
  real(c_double)::mpp,best,px
  integer::i
  real(c_double),parameter::ladder(9)=[.5d0,.2d0,.1d0,.05d0,.02d0,.01d0,.005d0,.002d0,.001d0]
  character(len=10)::t
  ! 0.5 m spans .606 atlas units
  mpp=.5d0/(.606d0*vh*.44d0*scene_zoom_eff)
  best=ladder(9)
  do i=1,9
   if(ladder(i)/mpp<=240d0)then
    best=ladder(i);exit
   end if
  end do
  px=best/mpp
  call rectangle(xr-nint(px),y-14,nint(px),3,ink)
  if(best>=.01d0)then
   t=trim(integer_text(nint(best*100)))//' cm'
  else
   t=trim(integer_text(nint(best*1000)))//' mm'
  end if
  call scale_note('Atlas  '//trim(t),xr,y-38)
 end subroutine
 subroutine cell_scale_bar(xr,y)
  integer,intent(in)::xr,y
  real(c_double)::upp,best,px
  integer::i
  real(c_double),parameter::ladder(6)=[5d0,2d0,1d0,.5d0,.2d0,.1d0]
  character(len=14)::t
  ! the schematic cell is about 5 um across
  upp=5d0/(.55d0*vh*.44d0*scene_zoom_eff)
  best=ladder(6)
  do i=1,6
   if(ladder(i)/upp<=240d0)then
    best=ladder(i);exit
   end if
  end do
  px=best/upp
  call rectangle(xr-nint(px),y,nint(px),3,ink)
  if(best>=1d0)then
   t=trim(integer_text(nint(best)))//' um'
  else
   t='0.'//trim(integer_text(nint(best*10)))//' um'
  end if
  call scale_note('Cell model  ~'//trim(t)//'  |  molecules enlarged',xr,y-24)
  call draw_size_ladder(width-300,177,1000._real64*best)
 end subroutine
 ! r7: the 3D scientific story is the chapter presentation and nothing else.
 subroutine draw_story_page()
  call draw_chapter_full()
 end subroutine
 ! Tick centres are separated by ten deposited Angstroms in the screen plane.
 ! Draw on the physical lattice so rounding is bounded by half a device pixel.
 subroutine draw_pmhc_ruler()
  integer::left,right,ybase,i,j,tick,thick
  integer(c_int32_t)::colour
  colour=rgba(245,240,226,255)
  left=(vx+20)*render_scale;ybase=(vy+vh-32)*render_scale
  right=left+nint(render_scale*10._real64*vh*scene_projection_gain*scene_zoom_eff/pmhc_radius_angstrom)
  tick=4*render_scale;thick=max(1,render_scale)
  do j=ybase-tick,ybase+tick
   if(j>=ybase.and.j<ybase+thick)then
    pixels(j*fw+left+1:j*fw+right+thick)=colour
   else
    do i=0,thick-1
     pixels(j*fw+left+i+1)=colour
     pixels(j*fw+right+i+1)=colour
    end do
   end if
  end do
  call label('1 nm (10 Angstrom)',vx+20,vy+vh-62,colour,1)
 end subroutine
 subroutine draw_exam_record(points,ids,n,colour,visible)
  logical,optional,intent(out)::visible
  real(real64),intent(in)::points(3,3)
  integer,intent(in)::ids(3),n
  integer(c_int32_t),intent(in)::colour
  real(real64)::x,y,z,prior_x,prior_y,clip(4),p(3)
  integer::i,g
  if(present(visible))visible=.false.
  clip=real([vx,vy,vx+vw-1,vy+vh-1],real64)
  do i=1,n
   p=points(:,i)+exam_shift(ids(i));g=molecule_chain(ids(i))
   if(g<1)return
   if(exam_effective(ids(i))==2)return
   if(exam_plane>0.and.dot_product(p,exam_normal)>exam_offset)return
   if(present(visible))then
    call scene_project(p,x,y,z)
    if(x<clip(1).or.y<clip(2).or.x>clip(3).or.y>clip(4))return
   end if
  end do
  if(present(visible))visible=.true.
  prior_x=0;prior_y=0
  do i=1,n
   p=points(:,i)+exam_shift(ids(i))
   call scene_project(p,x,y,z)
   if(i>1)call aa_line(prior_x,prior_y,x,y,colour,1.5d0,.true.,clip)
   call aa_line(x-4,y,x+4,y,colour,2d0,.false.,clip)
   call aa_line(x,y-4,x,y+4,colour,2d0,.false.,clip)
   prior_x=x;prior_y=y
  end do
 end subroutine
 ! A camera snapshot belongs to the view being left. Segments are contiguous
 ! observed runs of deposited secondary structure.
 subroutine select_focus_part(id)
  integer,intent(in)::id
  integer::chain
  chain=molecule_chain(id)
  if(chain==0)then
   if(focus_chain>0)call restore_focus_level()
   return
  end if
  if(focus_chain==0)then
   focus_camera(:,1)=[pmhc_yaw,pmhc_pitch,pmhc_zoom]
   focus_chain=chain;pmhc_zoom=min(2.4_real64,max(1.15_real64,pmhc_zoom*1.35_real64))
  else if(focus_chain==chain.and.focus_residue==0)then
   if(focus_segment==0.and.segment_first(id)>0)then
    focus_camera(:,2)=[pmhc_yaw,pmhc_pitch,pmhc_zoom]
    focus_segment=segment_first(id);pmhc_zoom=min(3.2_real64,pmhc_zoom*1.5_real64)
   else if(focus_segment==0.or.focus_segment==segment_first(id))then
    focus_camera(:,3)=[pmhc_yaw,pmhc_pitch,pmhc_zoom]
    focus_residue=id;pmhc_zoom=min(5._real64,max(2.4_real64,pmhc_zoom*2._real64))
   end if
  end if
  focus_hover=0
 end subroutine
 subroutine restore_focus_level()
  integer::level
  if(focus_residue>0)then
   level=3;focus_residue=0
  else if(focus_segment>0)then
   level=2;focus_segment=0
  else if(focus_chain>0)then
   level=1;focus_chain=0
  else
   return
  end if
  pmhc_yaw=focus_camera(1,level);pmhc_pitch=focus_camera(2,level);pmhc_zoom=focus_camera(3,level)
  focus_hover=0
 end subroutine
 subroutine draw_pmhc_focus()
  real(real64)::camera(6),distance,centre(3),sx,sy,sz,refpoints(3,3)
  integer::viewport(4),j,refids(3),pin_number,pin_id
  logical::has_reference
  integer(c_int32_t)::chain_key(3)
  character(len=32)::pocket_text
  camera=[scene_yaw,scene_pitch,scene_px,scene_py,scene_zoom_eff,scene_perspective]
  viewport=[vx,vy,vw,vh]
  vx=330;vy=215;vw=width-380;vh=height-365
  scene_perspective=0
  scene_yaw=pmhc_yaw;scene_pitch=pmhc_pitch;scene_px=0;scene_py=0
  scene_zoom_eff=pmhc_zoom*min(1d0,real(vw,real64)/real(vh,real64))
  if(focus_chain>0)then
   if(focus_residue>0)then
    centre=pmhc_point(:,focus_residue)
   else if(focus_segment>0)then
    centre=sum(pmhc_point(:,focus_segment:segment_last(focus_segment)),dim=2)/(segment_last(focus_segment)-focus_segment+1)
   else
    centre=sum(pmhc_point(:,pmhc_first(focus_chain):pmhc_last(focus_chain)),dim=2)/ &
           (pmhc_last(focus_chain)-pmhc_first(focus_chain)+1)
   end if
   call scene_project(centre,sx,sy,sz)
   scene_px=vx+.5_real64*vw-sx;scene_py=vy+.5_real64*vh-sy
  end if
  call rectangle(vx,vy,vw,vh,rgba(24,18,30,255))
  call scene_clear_depth()
  call begin_molecular_depth()
  if(pmhc_ribbons)then
   call draw_pmhc_ribbon(pmhc_by_b)
  else
   call draw_pmhc_backbone([0d0,0d0,0d0],1d0,.true.,pmhc_by_b)
  end if
  call draw_pmhc_landmarks(pmhc_pocket)
  call finish_molecular_depth()
  refids=[pmhc_caliper,0];refpoints=0
  refpoints(:,1)=pmhc_point(:,pmhc_caliper(1));refpoints(:,2)=pmhc_point(:,pmhc_caliper(2))
  has_reference=.false.;pin_number=0
  ! The native distance tool snaps its two labelled landmarks to the deposited
  ! centres. Crosshairs remain available for independent remeasurement.
  if(pmhc_measure.and.exam_mode>=1.and.exam_mode<=3)then
   call draw_exam_record(refpoints,refids,1,rgba(246,245,230,255))
   centre=refpoints(:,1);refpoints(:,1)=refpoints(:,2);refpoints(:,2)=centre
   refids=[pmhc_caliper(2),pmhc_caliper(1),0]
   call draw_exam_record(refpoints,refids,1,rgba(246,245,230,255))
  end if
  do j=1,exam_n
   if(exam_kind(j)==1.and.exam_ids(3,j)==-1)then
    if(pmhc_measure)call draw_exam_record(exam_xyz(:,:,j),exam_ids(:,j),2,rgba(246,245,230,255),has_reference)
    cycle
   end if
   call draw_exam_record(exam_xyz(:,:,j),exam_ids(:,j),exam_count(j),rgba(78,245,226,255))
   if(exam_kind(j)==3)then
    pin_number=pin_number+1;pin_id=exam_ids(1,j)
    if(exam_effective(pin_id)==2)cycle
    centre=exam_xyz(:,1,j)+exam_shift(pin_id)
    if(exam_plane>0.and.dot_product(centre,exam_normal)>exam_offset)cycle
    call scene_project(centre,sx,sy,sz)
    if(sx>=vx.and.sx<vx+vw-60.and.sy>=vy.and.sy<vy+vh-18) &
      call label('Pin '//trim(integer_text(pin_number)),nint(sx)+6,nint(sy)+4,rgba(78,245,226,255),1)
   end if
  end do
  call draw_pmhc_ruler()
  scene_perspective=camera(6)
  scene_yaw=camera(1);scene_pitch=camera(2);scene_px=camera(3);scene_py=camera(4);scene_zoom_eff=camera(5)
  vx=viewport(1);vy=viewport(2);vw=viewport(3);vh=viewport(4)
  if(focus_residue>0)then
   call label('9PKV / Chain '//pmhc_chain_name(focus_chain)//' / '//trim(pmhc_name(focus_residue))//' '//trim(integer_text(pmhc_author(focus_residue))),48,126,ink,2)
  else if(focus_segment>0)then
   call label('9PKV / Chain '//pmhc_chain_name(focus_chain)//' / Segment '//trim(integer_text(pmhc_author(focus_segment)))// &
    ' to '//trim(integer_text(pmhc_author(segment_last(focus_segment)))),48,126,ink,2)
  else if(focus_chain>0)then
   call label('9PKV / Chain '//pmhc_chain_name(focus_chain)//'  |  Select a segment or residue',48,126,ink,2)
  else
   call label('Peptide-HLA contact site  |  Select a chain',48,126,ink,2)
  end if
  call label('PDB 9PKV  /  Model 1  /  Cryo-EM, 2.72 Angstrom',50,182,purple,1)
  chain_key=[pmhc_colour(1,1,.false.),pmhc_colour(2,1,.false.),pmhc_colour(3,1,.false.)]
  if(pmhc_by_b)chain_key=ink
  call label('HLA-A*02:01  /  A',48,239,chain_key(1),1)
  call label('Beta-2 microglobulin  /  B',48,275,chain_key(2),1)
  call label('PRAME peptide  /  P',48,311,chain_key(3),1)
  if(pmhc_ribbons)then
   call label('Broad: alpha helix',48,363,ink,1)
   call label('Narrow helix: 3-10',48,389,ink,1)
   call label('Arrow: beta strand',48,415,ink,1)
  else
   call label('Backbone through',48,363,ink,1)
   call label('observed C-alpha atoms.',48,389,ink,1)
  end if
  call label('Gaps: unresolved residues',48,449,purple,1)
  if(pmhc_by_b)then
   call label('C-alpha B (Angstrom^2)',48,493,ink,1)
   call label('15.58 low',48,521,rgba(82,176,247,255),1)
   call label('130.17 high',48,547,rgba(251,143,73,255),1)
  end if
  pocket_text='Pockets: off'
  if(pmhc_pocket>0)then
   call label('Teal: pocket C-alpha sites',48,587,rgba(86,222,197,255),1)
   if(pmhc_pocket==1)then
    pocket_text='Pocket B / P2'
    call label('Anchor: P2 Leu',48,615,rgba(255,243,156,255),1)
   else
    pocket_text='Pocket F / P9'
    call label('Anchor: P9 Leu',48,615,rgba(255,243,156,255),1)
   end if
  end if
  if(pmhc_measure.and.has_reference)then
   distance=exam_value(1,2,refpoints)
   call label('Chain A  /  Ala69 to Gln155  /  C-alpha separation in 3D  /  '// &
              trim(real_text(distance,2))//' Angstrom',330,height-141,ink,1)
  end if
  call draw_size_ladder(44,height-155,1._real64)
  call button(1605,0,merge('Ribbon view','Trace view ',pmhc_ribbons),330,height-116,142,40,.true.)
  call button(1606,0,trim(pocket_text),485,height-116,184,40,.true.)
  call button(1607,0,merge('Caliper: on ','Caliper: off',pmhc_measure),680,height-116,151,40,.true.)
  call button(1608,0,merge('B factor: on ','B factor: off',pmhc_by_b),842,height-116,174,40,.true.)
  if(focus_residue>0.or.focus_segment>0)then
   call button(1601,0,merge('Back to segment','Back to chain  ',focus_residue>0.and.focus_segment>0),40,height-59,230,44,.true.)
  else if(focus_chain>0)then
   call button(1601,0,'Back to complex',40,height-59,230,44,.true.)
  else
   call button(1601,0,'Back to chapter',40,height-59,230,44,.true.)
  end if
  call button(1602,-1,'Turn left',330,height-59,132,44,.true.)
  call button(1602,1,'Turn right',471,height-59,142,44,.true.)
  call button(1603,-1,'Zoom -',623,height-59,110,44,pmhc_zoom>.55d0)
  call button(1603,1,'Zoom +',743,height-59,110,44,pmhc_zoom<merge(5d0,1.05d0,focus_chain>0))
  call button(1604,0,'Reset view',863,height-59,156,44,.true.)
 end subroutine
 subroutine therapy_action(id,arg)
  logical::ok_matrix,mask(7)
  integer,intent(in)::id,arg
  integer::k,j,i,well_cycle,well_stage,nread
  real(c_double)::phase_f,phase_c
  if(page==129)focus_hover=0
  select case(id)
  case(1600)
   if(page/=107.or.(story_chapter/=3.and.story_chapter/=9))return
   call leave_molecular_pick()
   exam_mode=0;exam_plane=0;exam_offset=0;exam_normal=0;exam_explode=0;exam_visibility=0;exam_residue_vis=-1;exam_n=0
   exam_n=1;exam_kind(1)=1;exam_count(1)=2;exam_ids(:,1)=[pmhc_caliper,-1];exam_xyz(:,:,1)=0
   exam_xyz(:,1,1)=pmhc_point(:,pmhc_caliper(1));exam_xyz(:,2,1)=pmhc_point(:,pmhc_caliper(2))
   exam_version=exam_version+1;pmhc_measure=.true.
   page=129;pmhc_drag=.false.;pmhc_yaw=-.85d0;pmhc_pitch=.12d0;pmhc_zoom=.9d0
   audio_chapter=0;play_all=.false.;request=10
  case(1601);if(page==129)then
   if(focus_chain>0)then
    call restore_focus_level()
   else
    page=107;call leave_molecular_pick()
   end if
   pmhc_drag=.false.
  end if
  case(1602);if(page==129)pmhc_yaw=pmhc_yaw+.25d0*arg
  case(1603);if(page==129)pmhc_zoom=max(.55d0,min(merge(5d0,1.05d0,focus_chain>0),pmhc_zoom*1.15d0**arg))
  case(1604);if(page==129)then
   pmhc_yaw=-.85d0;pmhc_pitch=.12d0;pmhc_zoom=.9d0
  end if
  case(1605);if(page==129)pmhc_ribbons=.not.pmhc_ribbons
  case(1606);if(page==129)pmhc_pocket=mod(pmhc_pocket+1,3)
  case(1607);if(page==129)pmhc_measure=.not.pmhc_measure
  case(1608);if(page==129)pmhc_by_b=.not.pmhc_by_b
  case(1680);story_projection=arg/=0
  case(1026)
   page=107;scene_play=.true.
   call apply_chapter(1);story_full=.true.
  case(1100);call apply_chapter(arg);story_full=.true.
  case(1511)
   call make_tcell_track();page=123;tcell_clock=0;track_play=.true.;track_follow=.false.
   play_all=.false.;request=10
  case(1512)
   if(tcell_clock>=1)tcell_clock=0
   track_play=.not.track_play
  case(1513);tcell_clock=0;track_play=.false.
  case(1514)
   if(arg<0)tcell_clock=max(0d0,(ceiling(2*tcell_clock)-1)*.5d0)
   if(arg>0)tcell_clock=min(1d0,(floor(2*tcell_clock)+1)*.5d0)
   track_play=.false.
  case(1515);track_follow=.not.track_follow
  case(1516);page=107;track_play=.false.
  case(1517);call start_cell_product();page=124
  case(1518)
   if(product_clock>=5)product_clock=0
   product_play=.not.product_play
  case(1519);product_clock=0;product_play=.false.
  case(1520)
   if(arg<0)product_clock=max(0d0,real(ceiling(product_clock)-1,c_double))
   if(arg>0)product_clock=min(5d0,real(floor(product_clock)+1,c_double))
   product_play=.false.
  case(1521);page=123;product_play=.false.
  case(1522)
   page=125;specimen_play=.false.;biopsy_drag=.false.;call select_slice(biopsy_slice)
  case(1523);call select_slice(biopsy_slice+arg)
  case(1524)
   if(section_segments>0.and.section_entry>.19d0.and.section_left<.19d0)then
    core_id=core_id+1;core_slice=biopsy_slice
    if(pair_ids(1)==0)then
     call store_pair_core(1)
    else if(pair_ids(2)==0.and.core_slice/=pair_slices(1))then
     call store_pair_core(2)
    end if
   end if
  case(1525)
   if(core_id>0.and.core_slice==biopsy_slice)then
    page=120;specimen_time=3d0;specimen_detail=.true.;specimen_play=.false.
   end if
  case(1526);page=120
  case(1527);page=126;call refresh_pair_curves()
  case(1528)
   if(arg==1.or.arg==2)then
    if(pair_can_store(arg))then
     call store_pair_core(arg);call refresh_pair_curves()
    end if
   end if
  case(1529)
   if(arg/10>=1.and.arg/10<=2.and.mod(arg,10)>=1.and.mod(arg,10)<=3)then
    if(pair_ids(arg/10)>0)then
     pair_levels(arg/10)=mod(arg,10);call refresh_pair_curves()
    end if
   end if
  case(1530);page=125;pair_play=.false.;call select_slice(biopsy_slice)
  case(1531)
   pair_reads=0;pair_ms=0;pair_selected=0;pair_play=.true.;call pair_acquire()
  case(1532);pair_reads=pair_cycles;pair_play=.false.;call pair_acquire()
  case(1533);pair_play=.not.pair_play.and.pair_reads<pair_cycles.and.any(pair_ids>0)
  case(1534)
   if(abs(arg)==1.or.abs(arg)==2)then
    if(pair_reads>0.and.pair_ids(abs(arg))>0)pair_selected(abs(arg))=max(1,min(pair_reads,pair_selected(abs(arg))+sign(1,arg)))
   end if
  case(1535)
   if(any(pair_ids>0))then
    if(pair_ids(noise_lane)==0)noise_lane=1
    page=127;noise_reads=pair_cycles;noise_ms=0;noise_play=.false.;noise_edit=.false.;call prepare_noise()
   end if
  case(1536)
   if(arg==1.or.arg==2)then
    if(pair_ids(arg)>0)then
     noise_lane=arg;noise_edit=.false.;call prepare_noise()
    end if
   end if
  case(1537)
   if(arg==0)then
    noise_edit=.true.;noise_digits='';noise_play=.false.
   else
    noise_seed=max(1,min(9999,noise_seed+sign(1,arg)));noise_edit=.false.;call prepare_noise()
   end if
  case(1538);noise_on=.not.noise_on;call prepare_noise()
  case(1539);noise_reads=0;noise_ms=0;noise_play=.true.;noise_edit=.false.;call prepare_noise()
  case(1540);noise_reads=pair_cycles;noise_play=.false.;call noise_acquire()
  case(1541);noise_play=.false.;noise_edit=.false.;page=126
  case(1542);noise_play=.not.noise_play.and.noise_reads<pair_cycles
  case(1544)
   invest_back=100;if(page==107.or.page==126)invest_back=page
   if(page==107)then
    play_all=.false.;request=10;audio_chapter=0
   end if
   page=128;investigation=1;if(arg>=1.and.arg<=3)investigation=arg
   invest_reads=45;invest_play=.false.;invest_zoom=.false.;call prepare_investigation()
  case(1545)
   if(arg>=0.and.arg<=3)then
    investigation=arg;invest_play=.false.;call prepare_investigation()
   end if
  case(1546);invest_reads=0;invest_ms=0;invest_play=.true.;call prepare_investigation()
  case(1547);invest_reads=pair_cycles;invest_play=.false.;call investigation_acquire()
  case(1548);invest_play=.not.invest_play.and.invest_reads<pair_cycles
  case(1549);invest_play=.false.;page=invest_back
  case(1550);invest_play=.false.;invest_reads=min(pair_cycles,invest_reads+1);call investigation_acquire()
  case(1551);invest_zoom=.not.invest_zoom
  case(1552)
   if(page==128.and.invest_reads==pair_cycles)then
    call export_investigation();request=2
   end if
  case(1553);if(page==128)request=33
  case(1492);page=120;specimen_time=0;specimen_yaw=0;specimen_detail=.true.;specimen_play=.true.;play_all=.false.;request=10
  case(1493)
   if(specimen_time>=9d0)specimen_time=0
   specimen_play=.not.specimen_play
  case(1494);specimen_time=max(0d0,min(9d0,3d0*(floor(specimen_time/3d0)+arg)));specimen_play=.false.
  case(1495);page=107
  case(1496);specimen_yaw=max(-.24d0,min(.24d0,specimen_yaw+.12d0*arg))
  case(1497);specimen_detail=.not.specimen_detail
  case(1498);specimen_play=.false.;request=32
  case(1499);specimen_play=.false.;call start_well_demo();page=121
  case(1500)
   if(well_elapsed>=well_total)well_elapsed=0
   well_play=.not.well_play
  case(1501)
   call well_position(well_cycle,well_stage,nread,phase_f,phase_c)
   well_elapsed=(max(1,min(well_demo%p%cycles,well_cycle+arg))-1)*well_edges(4);well_play=.false.
  case(1502)
   call well_position(well_cycle,well_stage,nread,phase_f,phase_c)
   well_elapsed=min(well_total,(well_cycle-1)*well_edges(4)+well_edges(well_stage))
   ! Snap a cycle boundary to its exact next start when roundoff is below one nanosecond.
   if(well_stage==4.and.well_elapsed<well_total)well_elapsed=well_elapsed+1d-9
   well_play=.false.
  case(1503)
   well_demo%ncy=well_demo%p%cycles;well_demo%npnt(1:2)=well_demo%ncy
   call calculate_cq(well_demo)
   well_cycle=well_demo%ncy
   if(well_demo%cq(1)>0)well_cycle=ceiling(well_demo%cq(1))
   well_elapsed=min(well_total,(well_cycle-1)*well_edges(4)+well_edges(3));well_reads=-1;well_play=.false.
  case(1507);if(page==122)then
    point_clock=0;point_play=.true.
   end if
  case(1508);if(page==122)then
    page=121;if(comparison_run>=0)page=128
   point_play=.false.
   end if
  case(1509);if(page==122.and.point_clock<point_end())point_play=.not.point_play
  case(1543);if(page==122)call next_hardware_cue()
  case(1510);if(page==122)then
    call point_position(well_stage,phase_f,phase_c)
    if(well_stage<=3)then
     point_clock=well_edges(well_stage)
    else
     point_clock=point_end()
    end if
    point_play=.false.
   end if
  case(1504);page=120;well_play=.false.
  case(1505);well_elapsed=well_total;well_play=.false.
  case(1506)
   call well_position(well_cycle,well_stage,nread,phase_f,phase_c)
   well_elapsed=min(well_total,nread*well_edges(4)+well_edges(3));well_play=.false.
  case(1101);scene_play=.not.scene_play
  case(1102);scene_yaw=scene_yaw+arg*.2d0
  case(1103)
   if(story_single)then
    story_depth=max(0,min(1000,story_depth+arg*60))
   else
    scene_zoom=max(.65d0,min(1.6d0,scene_zoom+arg*.1d0))
   end if
  case(1131);audio_chapter=story_chapter;request=9
  case(1132);audio_chapter=0;request=10
  case(1140);story_single=.not.story_single
  case(1141);call finish_story_acquisition();story_full=.false.;play_all=.false.;audio_chapter=0;request=10;page=100
  case(1142);play_all=.not.play_all
  case(1104);scene_yaw=0;scene_zoom=1;scene_time=0;story_depth=0;depth_target=0;scene_px=0;scene_py=0
  case(1105);recognition=mod(recognition,3)+1
  case(1106);show_skin=.not.show_skin
  case(1107)
   if(.not.active.and.story_rt_remaining<=0.and.hn>=th)then
    capacity_notice=.true.
   else if(.not.active.and.story_rt_remaining<=0)then
    tp=therapy_profile();call choose_profile(1);tp%cycles=45;tp%batches=1;tp%speed=1000;tp%targetcq=20+6*(abundance-1);story_rt_remaining=5000;scene_time=0;story_stage=5
   end if
  case(1108);abundance=mod(abundance,3)+1
  case(1300);page=113
  case(1301);if(startup_next>startup_count.and.startup_failed==0)page=100
  case(1302);page=113
  case(1400);request=11
  case(1401);request=12
  case(1402);request=13
  case(1403);request=14
  case(1404);request=34;page=114;reference_cursor=1;reference_page=1;reference_stack=1
  case(1420)
   if(arg>=1.and.arg<=bib_count)then
    reference_url_buffer=c_null_char;reference_url_length=min(1024,len_trim(bib_url(arg)))
    do k=1,reference_url_length
     reference_url_buffer(k)=bib_url(arg)(k:k)
    end do
    request=16
   end if
  case(1421)
   if(arg>0.and.reference_last>0)then
    reference_page=min(200,reference_page+1);reference_cursor=reference_last+1;reference_stack(reference_page)=reference_cursor
   else if(arg<0.and.reference_page>1)then
    reference_page=reference_page-1;reference_cursor=reference_stack(reference_page)
   end if
  case(1423)
   output_size=0;call set_name('CATRINA-Harvard-references.txt')
   do k=1,bib_count
    do j=1,len_trim(bib_text(k))
     call put_byte(iachar(bib_text(k)(j:j)))
    end do
    call put_byte(10);call put_byte(10)
   end do
   request=2
  case(1180);scene_play=.not.scene_play
  case(1181)
   scene_yaw=0;scene_pitch=0;scene_zoom=1;scene_pan_x=0;scene_pan_y=0;scene_labels_on=.true.
  case(1182);scene_yaw=scene_yaw+arg*.25d0
  case(1183)
   if(arg>0)scene_zoom=min(4d0,scene_zoom*1.25d0)
   if(arg<0)scene_zoom=max(.3d0,scene_zoom/1.25d0)
  case(1184)
   select case(arg)
   case(1);scene_pan_x=scene_pan_x-35
   case(2);scene_pan_x=scene_pan_x+35
   case(3);scene_pan_y=scene_pan_y-35
   case(4);scene_pan_y=scene_pan_y+35
   end select
  case(1185);scene_labels_on=.not.scene_labels_on
  case(1186);recognition=max(1,min(3,arg))
  case(1187)
   if(.not.scene_play)then
    scene_time=scene_time+.25d0
    if(story_stage==5)call md_advance(.25d0)
   end if
  case(1220);call mv_open(mv_si);mv_spin=.true.;page=111;audio_chapter=0;request=10
  case(1221);page=107;audio_chapter=story_chapter;request=8
  case(80);call mv_open(1+mod(mv_si-2+st_count,st_count))
  case(81);call mv_open(1+mod(mv_si,st_count))
  case(82);mv_show=1+mod(mv_show,4)
  case(83);mv_col=1+mod(mv_col,4)
  case(84);mv_cut=max(3d0,mv_cut-1)
  case(85);mv_cut=min(20d0,mv_cut+1)
  case(86);mv_dist=max(15d0,mv_dist/1.25d0)
  case(87);mv_dist=min(800d0,mv_dist*1.25d0)
  case(88);mv_spin=.not.mv_spin
  case(89);call mv_open(mv_si)
  case(91);call mv_clear()
  case(100);mv_clip=max(0d0,mv_clip-.05d0)
  case(101);mv_clip=min(.95d0,mv_clip+.05d0)
  case(1160)
   if(arg>=1.and.arg<=388)then
    sample_show(arg,graph_run)=.not.sample_show(arg,graph_run);all_samples=.true.
   end if
  case(1161);legend_page=max(0,legend_page+arg)
  case(1170);graph_zoomx(graph_context)=1;graph_zoomy(graph_context)=1;graph_panx(graph_context)=0;graph_pany(graph_context)=0
  case(1171);call graph_scale(arg,(graph_box(1)+graph_box(3))/2,(graph_box(2)+graph_box(4))/2)
  case(1172)
   select case(arg)
   case(1);graph_panx(graph_context)=graph_panx(graph_context)-.15d0/graph_zoomx(graph_context)
   case(2);graph_panx(graph_context)=graph_panx(graph_context)+.15d0/graph_zoomx(graph_context)
   case(3);graph_pany(graph_context)=graph_pany(graph_context)+.15d0/graph_zoomy(graph_context)
   case(4);graph_pany(graph_context)=graph_pany(graph_context)-.15d0/graph_zoomy(graph_context)
   end select
   call graph_clamp()
  case(1173);sample_show(:,graph_run)=.true.;all_samples=.true.;gene_show=.true.
  case(1150)
   if(.not.active)then
    lesson_serial(story_chapter)=0;call prepare_lesson(story_chapter)
   end if
  case(1151);lesson_play=.not.lesson_play
  case(1152);call finish_story_acquisition();lesson_reveal=45;lesson_play=.false.
  case(1157);lesson_molecule=.not.lesson_molecule
  case(1153,1154,1155)
   if(story_serial<1.or.story_serial>hn)return
   chosen=story_serial
   if(id==1155)then
    call therapy_export(chosen);if(output_size>0)request=2
   else
    lesson_return=.true.;audio_chapter=0;request=10;review_sample=1
    page=103;if(id==1154)page=102
   end if
  case(1156);page=107;lesson_return=.false.;audio_chapter=story_chapter;request=8
  case(1109)
   if(story_serial>0.and.story_serial<=hn)chosen=story_serial
   review_sample=1;page=103
  case(1023);request=7
  case(1025);request=7
  case(1024);call start_literature_demo(arg);if(active)page=103
  case(1000);page=100

  case(1002);call start_therapy();if(active)then
   page=103;call cue(2)
  else
   call cue(4)
  end if
  case(1003);call therapy_profile_export();request=2
  case(1004);request=6
  case(1005);if(hn>0)page=102
  case(1006);call therapy_export(chosen);if(output_size>0)request=2
  case(1007);page=103
  case(1008);page=101
  case(1009)
   therapy_edit=0;edit_buffer=''
   i=merge(1,2,tp%catalog==1)
   if(arg==3)then
    call choose_profile(3)
   else if(arg>=1.and.arg<=2.and.i/=arg)then
    workbench_draft(i)=tp;draft_set(i)=.true.
    if(draft_set(arg))then
     tp=workbench_draft(arg)
    else
     tp=therapy_profile();call choose_profile(arg)
    end if
   end if
   page=101
  case(1010)
   therapy_edit=arg;edit_buffer='';tmessage='Editing value.'
   if(arg>300.and.arg<=312)then
    edit_buffer=trim(tp%scodes(arg-300))
   else if(arg>200.and.arg<=224)then
    edit_buffer=trim(adjustl(therapy_value(arg-200)))
   else if(arg>100.and.arg<=100+tp%nref+1)then
    edit_buffer=trim(tp%genes(arg-100))
   end if
   workbench_initial_buffer=edit_buffer;edit_catalog=tp%catalog;edit_page=page
  case(1011)
   if(tp%nref<6)then
    tp%nref=tp%nref+1;tp%genes(tp%nref+1)='REF'//trim(integer_text(tp%nref))
   end if
  case(1012);if(tp%nref>1)tp%nref=tp%nref-1
  case(1013)
   tp%mode=3-tp%mode;tp%controls(4)=0;if(tp%mode==1)tp%controls(4)=1
  case(1031)
   ! toggle one gene on the curves page, but never hide every series at once
   if(arg>=1.and.arg<=7)then
    mask=selected_genes()
    if(.not.mask(arg))return
    if(gene_show(arg).and.count(mask.and.gene_show(1:7))>1)then
     gene_show(arg)=.false.
    else
     gene_show(arg)=.true.
    end if
   end if
  case(1032)
   if(.not.can_show_genes(arg))return
   select case(arg)
   case(0);gene_show=.true.
   case(1);gene_show=.false.;gene_show(1)=.true.
   case(2);gene_show=.true.;gene_show(1)=.false.
   end select
  case(1033)
   if(.not.active)tp%scodes=''
  case(1034);page=109
  case(1035)
   if(.not.active)then
    ! step through the presets: singleplex -> one tube -> target with each reference -> back
    call next_layout()
   end if
  case(1044)
   if(.not.active)call set_panel_layout(arg)
  case(1480)
   if(.not.active)then
    matrix_view=tp;call sync_crosstalk(matrix_view);page=119;therapy_edit=0
   end if
  case(1481);if(.not.active)matrix_view%cross_enabled=1-matrix_view%cross_enabled
   if(.not.active)ok_matrix=commit_matrix()
  case(1484,1485);call apply_calibration(id)
   if(.not.active)ok_matrix=commit_matrix()
  case(1482);if(.not.active)matrix_view%cross_matrix=0
   if(.not.active)ok_matrix=commit_matrix()
  case(1483)
   if(.not.active)then
    matrix_view%cross_matrix=0
    do i=1,cross_n(matrix_view)
     do j=1,cross_n(matrix_view)
      if(i/=j)matrix_view%cross_matrix(i,j)=.1d0
     end do
    end do
   end if
   if(.not.active)ok_matrix=commit_matrix()
  case(1474);opt_page=max(0,opt_page+arg)
  case(1470);page=118
  case(1471)
   if(chosen>=1.and.chosen<=hn.and.op_loaded)then
    op_bound(chosen)=.true.;call opt_evaluate(hist(chosen),chosen);tmessage=trim(op_note)
   end if
  case(1472);request=6
  case(1473)
   if(chosen>=1.and.chosen<=hn)op_bound(chosen)=.false.
  case(1450);page=115;recipe_rank=1;therapy_edit=0
  case(1451);recipe_rank=max(1,min(tube_count(tp),recipe_rank+arg));therapy_edit=0
  case(1452)
   if(.not.active)then
    therapy_edit=arg
    edit_buffer=trim(recipe_edit_value(arg))
    recipe_initial_buffer=edit_buffer
    tmessage='Editing value. Enter applies. Escape cancels.'
   end if
  case(1453);call reaction_recipe_export(tp);if(output_size>0)request=2
  case(1043)
   if(.not.active.and.arg>=1.and.arg<=7)call cycle_tube(arg)
  case(1036)
   ! step the gene through the available detection channels
   if(.not.active.and.arg>=1.and.arg<=7)call cycle_channel(arg)
  case(1462);page=117;therapy_edit=0;protocol_preview_ms=0;protocol_preview_play=.true.
  case(1491);protocol_preview_play=.not.protocol_preview_play
  case(1460);page=116
  case(1461)
   if(arg>=0.and.arg<=16)then
    tp%fault=arg;tmessage=trim(integer_text(arg))//'.  '//trim(fault_name(arg))
   end if
  case(1037);plate_page=1;page=110
  case(1038);plate_page=max(1,plate_page+arg)
  case(1041)
   if(.not.active)then
    if(tp%plate==96)then
     tp%plate=384
    else
     tp%plate=96
    end if
    plate_page=1
    over_plate=planned_wells(tp)>tp%plate
    if(over_plate)then
     tmessage='Design needs '//trim(integer_text(planned_wells(tp)))//' reactions: '// &
      trim(integer_text((planned_wells(tp)+tp%plate-1)/tp%plate))//' plates of '//trim(integer_text(tp%plate))//' wells.'
    else
     tmessage='Design fits one '//trim(integer_text(tp%plate))//'-well plate.'
    end if
   end if
  case(1039);all_samples=.not.all_samples
  case(1040);show_cq=.not.show_cq
  case(1015);review_sample=max(1,review_sample-1)
  case(1016)
   if(active)then
    review_sample=min(tr%ns,review_sample+1)
   else if(chosen>0)then
    review_sample=min(hist(chosen)%ns,review_sample+1)
   end if
  case(1017);chosen=max(1,chosen-1);review_sample=1
  case(1018);chosen=min(hn,chosen+1);review_sample=1
  case(1019)
   if(chosen>0)then
    if(profile_ok(tp))then
    if(hist(chosen)%virtual==1.and.hist(chosen)%complete/=1)then
     tmessage='A stopped virtual acquisition cannot be marked complete.';return
    end if
    hist(chosen)%p=tp;hist(chosen)%complete=1;call calculate_cq(hist(chosen))
    tmessage='Mapping and completion confirmed by user. Integrity/control failures remain blocking.'
    end if
   end if
  case(1020)
   if(.not.active)return
   story_rt_remaining=0;call therapy_stop();call cue(3)
  case(1110);if(chosen>0)then
   page=108;qc_tab=max(1,min(5,arg));qc_flags_page=0;qc_sample_page=0;qc_text_page=0
  end if
  case(1113);qc_flags_page=max(0,qc_flags_page+arg)
  case(1114);qc_sample_page=max(0,qc_sample_page+arg)
  case(1115);qc_text_page=max(0,qc_text_page+arg)
  case(1111);qc_gene=qc_gene+arg
  case(1112);call rq_export(chosen);if(output_size>0)request=2
  case(1021);call therapy_export_all();if(output_size>0)request=2
  end select
 end subroutine
 integer(c_int) function native_editing() bind(c)
  native_editing=merge(1,0,therapy_edit>0.or.noise_edit)
 end function
 subroutine therapy_key(value,cp)
  integer,intent(in)::value,cp
  integer::i,n,pos
  real(c_double)::v
  type(therapy_profile)::p
  logical::ok
  if(therapy_edit>=401)then
   call recipe_key(value,cp);return
  end if
  if(edit_catalog/=tp%catalog.or.edit_page/=page)then
   therapy_edit=0;edit_buffer='';tmessage='Edit cancelled on navigation.';return
  end if
  n=len_trim(edit_buffer)
  if(value==27)then
   therapy_edit=0;tmessage='Edit cancelled. Previous value retained.';return
  end if
  if(therapy_edit>=200.and.therapy_edit<=300)then
   call numeric_character(edit_buffer,value,cp)
  else
  if(value==8.and.n>0)edit_buffer(n:n)=' '
  if(n<23)then
   if(value>=48.and.value<=57)edit_buffer(n+1:n+1)=achar(value)
   if(value>=96.and.value<=105)edit_buffer(n+1:n+1)=achar(value-48)
   if(value==190.or.value==110)edit_buffer(n+1:n+1)='.'
   if(therapy_edit<200.or.therapy_edit>300)then
    if(value>=65.and.value<=90)edit_buffer(n+1:n+1)=achar(value)
    if(value==189)edit_buffer(n+1:n+1)='_'
    if(value==109.or.value==173)edit_buffer(n+1:n+1)='-'
   else if(n==0.and.(value==189.or.value==109))then
    edit_buffer(1:1)='-'
   end if
  end if
  end if
  if(value/=13)return
  if(edit_buffer==workbench_initial_buffer)then
   therapy_edit=0;tmessage='Previous value retained.';return
  end if
  p=tp;ok=.true.
  if(therapy_edit>300)then
   i=therapy_edit-300
   if(i<1.or.i>12)return
   p%scodes(i)=edit_buffer
  else if(therapy_edit<200)then
   i=therapy_edit-100
   if(i<1.or.i>p%nref+1)return
   p%genes(i)=edit_buffer
  else
   pos=1;call json_number(edit_buffer,len_trim(edit_buffer),pos,v,ok)
   if(.not.ok.or.pos<=len_trim(edit_buffer))then
   tmessage='Enter a valid number. Previous value retained.';return
  end if
   i=therapy_edit-200
   if(integer_field(i))then
    if(abs(v-anint(v))>0.or.v<0.or.v>1000000)then
     tmessage='Invalid whole number. Existing value retained.';return
    end if
   end if
   select case(i)
   case(1)
    p%samples=nint(v)
    if(p%samples>=1.and.p%samples<tp%samples)p%scodes(p%samples+1:)=''
   case(2);p%extracts=nint(v)
   case(3);p%reps=nint(v)
   case(4);p%cycles=nint(v)
   case(5);p%batches=nint(v)
   case(6);p%seed=nint(v)
   case(7:10);p%controls(i-6)=nint(v)
   case(11);p%targetcq=v
   case(12);p%refcq=v
   case(13);p%efficiency=v
   case(14);p%threshold=v
   case(15);p%rt_yield=v
   case(16);p%rep_sd=v
   case(17);p%minrep=nint(v)
   case(18);p%speed=v
   case(19);p%copyfactor=v
   case(20);p%fault=nint(v)
   case(21);p%std_m=v
   case(22);p%std_b=v
   case(23);p%dna_ng=v
   case(24);p%plex_shift=v
   end select
  end if
  if(profile_ok(p))then
   entry_feedback=0
   tp=p;therapy_edit=0;tmessage='Research parameter validated and applied.'
   call cue(1);cap_note=''
   ! the notice is a line on the page, not a pop-up: the alert sounds only when the design
   ! first crosses onto a second plate, and stays silent while it is edited above that point
   if(planned_wells(tp)>tp%plate)then
    if(.not.over_plate)then
     call cue(5)
     tmessage='Design needs '//trim(integer_text(planned_wells(tp)))//' reactions: more than one '// &
      trim(integer_text(tp%plate))//'-well plate. The plate map pages across plates.'
    end if
    over_plate=.true.
   else
    over_plate=.false.
   end if
  else
   entry_feedback=1
   therapy_edit=0
   ! distinguish "too big for this build" from an otherwise invalid entry
   cap_note=demo_cap_note(p)
   if(len_trim(cap_note)>0)then
    call cue(5);tmessage='Demonstration limit: '//trim(cap_note)//' Nothing was changed.'
   else
    call cue(4);tmessage='Value or profile invalid. No setting changed. Select the field to retry.'
   end if
  end if
 end subroutine

 integer(c_int) function native_entry_feedback() bind(c)
  native_entry_feedback=entry_feedback
 end function

 integer(c_int) function native_therapy_file(a,n) bind(c) result(ok)
  integer(c_int),value::n
  integer(c_int8_t),intent(in)::a(n)
  integer::before
  before=hn;call therapy_file(a,n);dirty=.true.;ok=0
  if(hn>before.or.index(tmessage,'Research profile validated')==1)ok=1
  if(hn>before)then
   page=102
  else
   page=101
  end if
 end function
 ! Test hook: exposes the UI state and the live button rectangles so that automated sweeps can
 ! click what the application actually draws. Read-only; it changes no state.
 ! r7: lets the host run a command by its button identifier - used by the voice commands.
 ! Only presentation state crosses this boundary. Acquisition and instrument
 ! configuration have their own lifetime and are never rewound by navigation.
 ! The browser transports one fixed, versioned record. Coordinates are centered
 ! 9PKV model coordinates; lengths are converted to Angstroms by exam_value.
 integer(c_int) function native_exam_parts(action,id,values) result(ok) bind(c)
  integer(c_int),value::action,id
  integer(c_int),intent(inout)::values(pmhc_n)
  integer::g
  ok=0;if(page/=129)return
  select case(action)
  case(0)
   values=exam_residue_vis
  case(1)
   if(any(values< -1).or.any(values>2))return
   exam_residue_vis=values;dirty=.true.;exam_version=exam_version+1
  case(2)
   if(id<1.or.id>pmhc_n)return
   if(values(1)<0.or.values(1)>3)return
   g=molecule_chain(id)
   if(values(1)==3)then
    exam_residue_vis=-1;exam_visibility=2;exam_visibility(g)=1;exam_residue_vis(id)=0
   else
    if(exam_visibility(g)==2.and.values(1)/=2)exam_visibility(g)=1
    exam_residue_vis(id)=values(1)
   end if
   dirty=.true.;exam_version=exam_version+1
  end select
  ok=1
 end function
 integer(c_int) function native_examine(action,arg,data) result(ok) bind(c)
  integer(c_int),value::action,arg
  real(c_double),intent(inout)::data(32+15*exam_max)
  integer::j,k,n,t,kind,ct,ids(3)
  ok=0;if(page/=129)return
  select case(action)
  case(0)
   ok=exam_version;return
  case(1)
   data=0
   data(1:7)=[1._real64,real(exam_version,real64),real(exam_mode,real64),real(exam_plane,real64),exam_offset,exam_explode,real(exam_n,real64)]
   data(8:10)=exam_visibility;data(11:13)=exam_normal;data(14:16)=[pmhc_yaw,pmhc_pitch,pmhc_zoom]
   data(17:23)=[focus_chain,focus_segment,focus_residue,merge(1,0,pmhc_ribbons),merge(1,0,pmhc_by_b),merge(1,0,pmhc_measure),pmhc_pocket]
   data(24:32)=reshape(focus_camera,[9])
   do j=1,exam_n
    k=32+15*(j-1)
    data(k+1:k+3)=[real(exam_kind(j),real64),real(exam_count(j),real64),exam_value(exam_kind(j),exam_count(j),exam_xyz(:,:,j))]
    if(exam_kind(j)==2.and.exam_count(j)==2)data(k+3)=exam_value(1,2,exam_xyz(:,:,j))
    data(k+4:k+6)=exam_ids(:,j);data(k+7:k+15)=reshape(exam_xyz(:,:,j),[9])
   end do
   ok=1;return
  case(2)
   if(arg<0.or.arg>4)return
   ! Abandon an unfinished measurement when switching tools.
   if(arg/=exam_mode.and.exam_n>0)then
    j=exam_n
    if((exam_kind(j)==1.and.exam_count(j)<2).or.(exam_kind(j)==2.and.exam_count(j)<3))exam_n=exam_n-1
   end if
   exam_mode=arg
  case(3)
   if(arg<0.or.arg>4)return
   exam_plane=arg;exam_normal=0
   if(arg>=1.and.arg<=3)exam_normal(arg)=1
   if(arg==4)exam_normal=exam_axes(:,3)
  case(4)
   if(.not.(abs(data(1))<=1))return
   exam_offset=data(1)
  case(5)
   if(.not.(data(1)>=0.and.data(1)<=1))return
   exam_explode=data(1)
  case(6)
   if(arg<1.or.arg>3.or..not.(data(1)>=0.and.data(1)<=3))return
   t=nint(data(1))
   exam_residue_vis(pmhc_first(arg):pmhc_last(arg))=-1
   if(t==3)then
    exam_residue_vis=-1;exam_visibility=2;exam_visibility(arg)=0
   else
    exam_visibility(arg)=t
   end if
  case(7)
   exam_n=0
  case(8)
   exam_n=max(0,exam_n-1)
  case(9)
   if(any(.not.(abs(data)<=1.e8_real64)))return
   if(abs(data(1)-1)>1.e-12_real64)return
   if(any(data(3:4)<0).or.any(data(3:4)>4).or.abs(data(5))>1.or.data(6)<0.or.data(6)>1)return
   if(data(7)<0.or.data(7)>exam_max.or.any(data(8:10)<0).or.any(data(8:10)>2))return
   if(data(16)<.3_real64.or.data(16)>5.or.data(17)<0.or.data(17)>3)return
   if(any(data(18:19)<0).or.any(data(18:19)>pmhc_n).or.any(data(20:22)<0).or.any(data(20:22)>1))return
   if(data(23)<0.or.data(23)>2.or.any(abs(data(11:13))>1.000001_real64))return
   if(nint(data(4))>0.and.abs(norm2(data(11:13))-1)>1.e-6_real64)return
   if(nint(data(18))>0)then
    if(segment_first(nint(data(18)))/=nint(data(18)).or.molecule_chain(nint(data(18)))/=nint(data(17)))return
   end if
   if(nint(data(19))>0.and.molecule_chain(nint(data(19)))/=nint(data(17)))return
   n=nint(data(7))
   do j=1,n
    k=32+15*(j-1);kind=nint(data(k+1));ct=nint(data(k+2));ids=nint(data(k+4:k+6))
    if(kind<1.or.kind>3.or.ct<1.or.ct>3)return
    if((kind==1.and.ct>2).or.(kind==3.and.ct/=1))return
    if(any(ids(1:ct)<1).or.any(ids(1:ct)>pmhc_n).or.any(abs(data(k+7:k+15))>4))return
   end do
   exam_mode=nint(data(3));exam_plane=nint(data(4));exam_offset=data(5);exam_explode=data(6);exam_n=n
   exam_visibility=nint(data(8:10));exam_normal=data(11:13);pmhc_yaw=data(14);pmhc_pitch=data(15);pmhc_zoom=data(16)
   focus_chain=nint(data(17));focus_segment=nint(data(18));focus_residue=nint(data(19))
   pmhc_ribbons=data(20)>.5d0;pmhc_by_b=data(21)>.5d0;pmhc_measure=data(22)>.5d0;pmhc_pocket=nint(data(23))
   focus_camera=reshape(data(24:32),[3,3]);focus_hover=0
   do j=1,n
    k=32+15*(j-1);exam_kind(j)=nint(data(k+1));exam_count(j)=nint(data(k+2))
    exam_ids(:,j)=nint(data(k+4:k+6));exam_xyz(:,:,j)=reshape(data(k+7:k+15),[3,3])
   end do
  case default
   return
  end select
  dirty=.true.;exam_version=exam_version+1;ok=1
 end function
 integer(c_int) function native_console_camera(write_mode,pose) result(ok) bind(c)
  integer(c_int),value::write_mode
  real(c_double),intent(inout)::pose(9)
  ok=0
  if(write_mode/=0.and.write_mode/=1)return
  if(page/=107)return
  if(write_mode==0)then
   pose=[scene_yaw,scene_pitch,scene_zoom,scene_pan_x,scene_pan_y,scene_time,lesson_ms, &
         real(story_depth,c_double),real(depth_target,c_double)]
  else
   if(any(.not.(abs(pose)<=huge(1d0))))return
   if(pose(3)<=0.or.any(pose(8:9)<0).or.any(pose(8:9)>1000))return
   scene_yaw=pose(1);scene_pitch=pose(2);scene_zoom=pose(3)
   scene_pan_x=pose(4);scene_pan_y=pose(5);scene_time=pose(6);lesson_ms=pose(7)
   story_depth=nint(pose(8));depth_target=nint(pose(9))
  end if
  if(write_mode==1)dirty=.true.
  ok=1
 end function
 integer(c_int) function native_console_location() result(code) bind(c)
  code=0
  if(page==107)code=story_chapter
  if(page==122)code=10
 end function
 integer(c_int) function native_console_view(target) result(ok) bind(c)
  integer(c_int),value::target
  integer::old
  ok=0
  if(target<1.or.target>10)return
  old=story_chapter
  if(page==107.and.old==target)then
   ok=1;return
  end if
  if(page==107.and.old>=1.and.old<=9)then
   chapter_pose(:,old)=[scene_yaw,scene_pitch,scene_zoom,scene_pan_x,scene_pan_y,scene_time,lesson_ms]
   chapter_depth(:,old)=[story_depth,depth_target]
   chapter_pose_saved(old)=.true.
  end if
  if(target==10)then
   ok=1;return
  end if
  if(page==129)call leave_molecular_pick()
  page=107;story_full=.true.
  call apply_chapter(int(target))
  if(chapter_pose_saved(target))then
   scene_yaw=chapter_pose(1,target);scene_pitch=chapter_pose(2,target);scene_zoom=chapter_pose(3,target)
   scene_pan_x=chapter_pose(4,target);scene_pan_y=chapter_pose(5,target);scene_time=chapter_pose(6,target)
   lesson_ms=chapter_pose(7,target);story_depth=chapter_depth(1,target);depth_target=chapter_depth(2,target)
  end if
  dirty=.true.;ok=1
 end function
 integer(c_int) function native_command(id,arg) bind(c) result(okc)
  integer(c_int),value::id,arg
  okc=0
  if(id==1020.and..not.active)return
  select case(id)
  case(1821)
   shell_navigation=.true.;okc=1;return
  case(1822)
   okc=nav_count;return
  case(1823)
   if(nav_count>0)then
    therapy_edit=0;edit_buffer=''
    page=nav_pages(nav_count)
    if(page==107.and.story_chapter/=nav_chapters(nav_count))call apply_chapter(nav_chapters(nav_count))
    nav_count=nav_count-1
    nav_current=page;nav_chapter=story_chapter;dirty=.true.;okc=1
   end if
   return
  case(1816)
   okc=keyboard_control(arg);return
  case(1810)
   if(page==107.and.arg>=0.and.fw>0)okc=story_at_pixel(mod(arg,fw),arg/fw)
   return
  case(1811)
   if(page==107.and.arg>0)then
    if(.not.story_has_part(arg))return
   else if(arg/=0)then
    return
   end if
   story_selected=arg;okc=arg;dirty=.true.;return
  case(1812)
   if(page==107)okc=story_selected
   return
  case(1813)
   okc=-1
   if(page==107.and.story_frame_valid.and.arg>=4.and.arg/4<=size(story_label_box,2)) &
    okc=story_label_box(mod(arg,4)+1,arg/4)
   return
  case(1815)
   if(page==107.and.arg>=0.and.arg<=size(story_visible))then
    if(story_hover/=arg)dirty=.true.
    story_hover=arg;okc=arg
   end if
   return
  case(1814)
   if(page==107)then
    if(story_has_part(arg))okc=1
   end if
   return
  end select
  if(id==1)then
   page=100;therapy_edit=0;audio_chapter=0;play_all=.false.;request=10;lesson_return=.false.;okc=1
  else
   call therapy_action(id,arg);okc=1
  end if
  dirty=.true.
 end function
 ! r7: the host reads and clears the sound cue.
 integer(c_int) function native_sound() bind(c) result(v)
  v=sound_cue;sound_cue=0
 end function
 subroutine native_probe(a,n) bind(c)
  integer(c_int),value::n
  integer(c_int),intent(out)::a(n)
  integer::i,k,cycle,stage,reads,direction,pairs
  real(c_double)::fraction,setpoint,age,opening(2),progress,at(3),gap
  logical::parent(2),daughter(2,2)
  type(c_ptr)::ptr
  a=0
  if(dirty)ptr=native_render()
  if(n>=5)a(1:5)=[page,nb,therapy_edit,len_trim(edit_buffer),render_scale]
  if(n>=7)a(6:7)=[sound_cue,sound_seq]
  if(n>=9)a(8:9)=[story_chapter,audio_chapter]
  do i=1,nb
   k=9+(i-1)*7
   if(k+7>n)exit
   a(k+1:k+7)=buttons(1:7,i)
  end do
  ! Opt-in QA fields after the complete existing button array.
  if(n>=1418.and.(page==121.or.page==122))then
   call well_position(cycle,stage,reads,fraction,setpoint)
   a(1410:1418)=[cycle,stage,reads,nint(setpoint*100),nint(well_demo%cq(1)*1000), &
    nint(well_demo%cq(2)*1000),merge(1,0,well_play),hn,well_demo%p%cycles]
   if(n>=1424)then
    call well_hardware_state(stage,reads,direction,age)
    a(1419:1424)=[direction,merge(1,0,age>=0.and.age<=1),reads,0,0,nint(min(1d0,age)*1000)]
    if(reads>0)a(1422:1423)=nint(well_demo%y(reads,1:2)*1000)
   end if
  end if
  if(n>=1432.and.page==122)then
   call point_position(stage,fraction,setpoint)
   a(1425:1432)=[point_lane,point_cycle,nint(well_demo%y(point_cycle,point_lane)*1000),stage, &
    merge(1,0,stage==4),merge(1,0,point_play),nint(1000*point_clock/point_end()),well_reads]
   if(n>=1439)then
    call base_pair_state(stage,fraction,parent,daughter,opening,progress)
    pairs=count(daughter)
    a(1433:1439)=[4,pairs,4+pairs,2+count(daughter(:,2)),count(parent),pairs, &
     2*(merge(1,0,parent(1))+count(daughter(1,:)))+3*(merge(1,0,parent(2))+count(daughter(2,:)))]
   end if
  end if
  if(n>=1488)then
   a(1473:1474)=pair_ids;a(1475:1476)=pair_slices
   a(1481:1482)=pair_selected;a(1487:1488)=[pair_reads,hn]
   do k=1,2
    if(pair_ids(k)==0)cycle
    a(1476+k)=nint(1000*pair_amount(pair_levels(k)))
    if(.not.allocated(pair_assay))cycle
    a(1478+k)=nint(1000*pair_assay%cq(k));i=pair_selected(k)
    if(i>0.and.i<=pair_reads)then
     a(1482+k)=nint(1000*pair_assay%y(i,k))
     if(pair_reads>=6)a(1484+k)=nint(1000*(pair_assay%y(i,k)-early_read_baseline(pair_assay,k)))
    end if
   end do
  end if
  if(n>=1558.and.page==129)a(1549:1558)=[focus_chain,focus_residue,focus_hover,molecule_chain(focus_hover), &
   nint(pmhc_yaw*1d6),nint(pmhc_pitch*1d6),nint(pmhc_zoom*1d6),merge(1,0,pmhc_orbit),pmhc_author(max(1,focus_residue)),focus_segment]
  if(n>=1548.and.page==128.and.allocated(fault_pair))then
   a(1531:1548)=[investigation,invest_reads,merge(1,0,invest_play),42,300,nint(invest_tau*1000),1000,nint(invest_gain*1000), &
    0,nint(invest_noise),nint(1000*fault_pair%cq(1:2)),0,0,0,nint(1000*invest_tube),hn]
   if(all(invest_upper>0))a(1543)=nint(1000*(fault_pair%cq(2)-fault_pair%cq(1)))
   if(invest_reads>0)a(1544:1545)=nint(1000*fault_pair%y(invest_reads,1:2))
  end if
  if(n>=1530.and.page==122)then
   call point_position(stage,fraction,setpoint)
   call read_hardware_state(stage,fraction,progress,k,age)
   a(1521:1530)=[nint(1000*setpoint),nint(1000*progress),nint(1000*(progress-setpoint)),k, &
    merge(1,0,k>=1.and.k<=6),merge(1,0,k==7),point_cycle-merge(0,1,k==7), &
    nint(1000*well_demo%y(point_cycle,point_lane)),point_cycle,point_lane]
  end if
  if(n>=1520.and.page==127.and.allocated(noise_assay))then
   a(1501:1513)=[noise_lane,pair_ids(noise_lane),pair_slices(noise_lane),nint(1000*pair_amount(pair_levels(noise_lane))), &
    noise_seed,merge(1,0,noise_on),noise_reads,merge(1,0,noise_play),nint(noise_assay%cq(1:2)*1000),0,nint(noise_mid*1000),2050]
   if(all(noise_upper>0))a(1511)=nint((noise_assay%cq(2)-noise_assay%cq(1))*1000)
   if(noise_reads>=6)then
    do k=1,2
     a(1513+k)=nint(1000*(early_read_baseline(noise_assay,k)+noise_assay%p%threshold))
    end do
   end if
   if(noise_reads>0)a(1516:1517)=nint(1000*noise_assay%y(noise_reads,1:2))
   a(1518:1520)=[noise_upper,hn]
  end if
  if(n>=1500)then
   a(1497:1500)=[max(0,pair_upper(1)-1),pair_upper(1),max(0,pair_upper(2)-1),pair_upper(2)]
  end if
  if(n>=1496)then
   do k=1,2
    call pair_plot_rect(k,a(1489+(k-1)*4:1492+(k-1)*4))
   end do
  end if
  if(n>=1469)then
   a(1460:1469)=[biopsy_slice,nint(slice_offset(biopsy_slice)*1d6),section_segments,nint(section_entry*1d6), &
     core_id,core_slice,well_core,well_slice,merge(well_core,0,page==122.and.point_lane==1),merge(point_cycle,0,page==122)]
  end if
  if(n>=1472)a(1470:1472)=[slider_left(),width-80,360]
  if(n>=1459.and.page==124)then
   call product_position(stage,fraction,i,k)
   a(1451:1459)=[stage,nint(1000*fraction),i,k,product_reads,nint(1000*product_assay%cq(1)), &
    nint(10*product_copies),merge(1,0,product_play),hn]
  end if
  if(n>=1450.and.page==123)then
   call track_position(at,k,stage,gap)
   a(1440:1450)=[nint(1000*tcell_clock),stage,merge(1,0,track_follow),merge(1,0,track_play), &
    nint(1000*at),nint(1000*gap),k,turn_log(k),hn]
  end if
 end subroutine
 ! Report the file's own calls before an assay profile has been confirmed.
 subroutine source_cq_rows(r,s)
  type(therapy_run),intent(in)::r
  integer,intent(in)::s
  integer::i,j,k,n,m,yy
  logical::seen_target
  real(c_double)::mean,ss,delta
  character(len=64)::value
  call label('Reported Cq from file | sample '//trim(integer_text(s))//' of '//trim(integer_text(r%ns))//' | -- = unavailable',60,372,cyan,1)
  call label('Source target',60,405,purple,1)
  call label('Mean Cq',480,405,purple,1)
  call label('SD',610,405,purple,1)
  call label('Reported / recorded',760,405,purple,1)
  k=0
  do i=1,r%nm
   if(r%role(i)/=0.or.r%si(i)/=s)cycle
   seen_target=.false.
   do j=1,i-1
    if(r%role(j)==0.and.r%si(j)==s.and.r%target(j)==r%target(i))then
     seen_target=.true.;exit
    end if
   end do
   if(seen_target)cycle
   yy=435+24*k
   if(yy>height-175)then
    call label('More targets in source details',60,yy,orange,1)
    exit
   end if
   n=0;m=0;mean=0;ss=0
   do j=i,r%nm
    if(r%role(j)/=0.or.r%si(j)/=s.or.r%target(j)/=r%target(i))cycle
    m=m+1
    if(r%storedcq(j)<=0)cycle
    n=n+1;delta=r%storedcq(j)-mean;mean=mean+delta/n
    ss=ss+delta*(r%storedcq(j)-mean)
   end do
   call label(trim(r%target(i)),60,yy,ink,1)
   value='--';if(n>0)value=real_text(mean,3)
   call label(trim(value),480,yy,ink,1)
   value='--';if(n>1)value=real_text(sqrt(max(0d0,ss)/(n-1)),3)
   call label(trim(value),610,yy,ink,1)
   call label(trim(integer_text(n))//' / '//trim(integer_text(m)),760,yy,ink,1)
   k=k+1
  end do
 end subroutine

 subroutine native_therapy_status(a) bind(c)
  integer(c_int),intent(out)::a(16)
  a=[merge(1,0,active),hn,chosen,tp%catalog,tp%mode,tp%nref,tr%nm,tr%ncy,tp%controls,tp%samples,tp%reps,tp%cycles,planned_wells(tp)]
 end subroutine

end module

