program well_command_check
  use, intrinsic :: iso_c_binding, only: c_double, c_int, c_ptr
  use native_ui, only: native_tick, native_command, native_render, well_position, &
    well_hardware_state, &
    page, well_total, well_edges, well_elapsed, well_play, well_reads
  implicit none
  integer, parameter :: guarded(6)=[1500,1501,1502,1503,1505,1506]
  integer :: direction
  real(c_double) :: age
  integer :: i, k, arg, rc, page0, reads0, cycle, stage, reads
  real(c_double) :: elapsed0, f, setpoint, period
  type(c_ptr) :: p

  ! Finish startup the way the page does.
  do i=1,300
    rc=native_tick(100d0); p=native_render()
  end do

  ! Precondition: if a tick or render path ever starts the demo, this test is void.
  call check(page==100,'startup did not reach page 100')
  call check(well_total<=0 .and. well_edges(4)<=0,'demo was initialised by startup')

  ! 1. Guarded commands must leave the transport state alone, for either argument sign.
  do k=1,size(guarded)
    do arg=-1,1,2
      well_play=.true.   ! every unguarded branch either toggles or clears this
      page0=page; elapsed0=well_elapsed; reads0=well_reads
      rc=native_command(int(guarded(k),c_int),int(arg,c_int))
      call check(well_play,'well_play changed by command '//code(guarded(k)))
      call check(page==page0,'page changed by command '//code(guarded(k)))
      call check(abs(well_elapsed-elapsed0)<=0,'well_elapsed changed by command '//code(guarded(k)))
      call check(well_reads==reads0,'well_reads changed by command '//code(guarded(k)))
      call check(well_total<=0,'demo initialised by command '//code(guarded(k)))
    end do
  end do

  ! 2. Root cause: the divide itself is safe before initialisation.
  call well_position(cycle,stage,reads,f,setpoint)
  call check(cycle==1 .and. stage==1 .and. reads==0,'uninitialised position is not cycle 1, stage 1, 0 reads')
  call check(abs(f)<=0,'uninitialised phase fraction is not zero')
  call check(abs(setpoint-95d0)<1d-12,'uninitialised setpoint is not the denaturation default')

  ! 2b. The second divide is in a different routine. reads>0 reaches it.
  call well_hardware_state(3,1,direction,age)
  call check(abs(age+1d0)<=0 .and. direction==0,'uninitialised hardware state reports a read age')
  call well_hardware_state(2,1,direction,age)
  call check(direction==0 .and. abs(age+1d0)<=0,'uninitialised hardware reports heating or cooling')

  ! 3. 1504 is deliberately not guarded.
  well_play=.true.
  rc=native_command(1504_c_int,1_c_int)
  call check(page==120 .and. .not.well_play,'1504 must work before initialisation')
  p=native_render()

  ! 4. Positive control: after 1499 the same commands must act.
  rc=native_command(1499_c_int,0_c_int)
  p=native_render()
  call check(page==121 .and. well_total>0,'1499 did not start the demo')
  ! Default protocol: 15 s at 95 C, 60 s at 60 C, 3 C/s both ways.
  period=15d0+35d0/3d0+60d0+35d0/3d0
  call check(abs(well_edges(4)-period)<1d-9,'cycle period differs from hand calculation')
  rc=native_command(1501_c_int,1_c_int)
  call check(abs(well_elapsed-period)<1d-9 .and. .not.well_play,'1501 did not advance one cycle')
  rc=native_command(1505_c_int,1_c_int)
  call check(abs(well_elapsed-well_total)<=0,'1505 did not go to the full series')
  p=native_render()

  print '(a)','PASS well-demo transport: guarded before initialisation, active after'
contains
  subroutine check(ok,message)
    logical,intent(in) :: ok
    character(*),intent(in) :: message
    if(.not.ok) error stop 'well_command_check: '//message
  end subroutine
  function code(n) result(s)
    integer,intent(in) :: n
    character(4) :: s
    write(s,'(i4)') n
  end function
end program
