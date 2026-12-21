! SPDX-License-Identifier: GPL-3.0-only
module history_archive
 use iso_c_binding, only: c_int
 use native_io, only: output_size
 use therapy_model, only: active,hn,chosen,hist,tmessage
 use therapy_io, only: therapy_export_all
 use optical_qc, only: opt_evaluate
 implicit none
 private
 public :: native_history_archive
contains
 integer(c_int) function native_history_archive() bind(c) result(ok)
  character(len=len(tmessage))::previous_message
  ok=0;output_size=0
  if(active.or.hn==0)return
  previous_message=tmessage
  call therapy_export_all()
  if(output_size>0)ok=1
  ! Batch formatting evaluates each run. Restore the selected run's QC view.
  if(chosen>=1.and.chosen<=hn)call opt_evaluate(hist(chosen),chosen)
  tmessage=previous_message
 end function
end module
