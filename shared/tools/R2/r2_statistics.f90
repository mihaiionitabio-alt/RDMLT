! SPDX-License-Identifier: GPL-3.0-only
module r2_statistics
  use iso_fortran_env, only: real64
  use, intrinsic :: ieee_arithmetic, only: ieee_is_finite, ieee_quiet_nan, ieee_value
  implicit none
  private
  public :: arithmetic_mean, sample_sd, fluorescence_window_stats
contains
  ! Arithmetic mean sum(x)/n, in the units of x. The unmasked R2 C API
  ! passes all supplied values through, including any IEEE exceptional values.
  pure function arithmetic_mean(values) result(mean)
    real(real64), intent(in) :: values(:)
    real(real64) :: mean
    integer :: i

    if (size(values) == 0) then
      mean = ieee_value(0.0_real64, ieee_quiet_nan)
      return
    end if
    mean = 0.0_real64
    do i = 1, size(values)
      mean = mean + values(i)
    end do
    mean = mean / size(values)
  end function

  ! Sample standard deviation sqrt(sum((x-mean)**2)/(n-1)), in the units
  ! of x. The caller supplies the mean over the same observations.
  pure function sample_sd(values, mean) result(sd)
    real(real64), intent(in) :: values(:), mean
    real(real64) :: sd
    integer :: i

    if (size(values) < 2) then
      sd = ieee_value(0.0_real64, ieee_quiet_nan)
      return
    end if
    sd = 0.0_real64
    do i = 1, size(values)
      sd = sd + (values(i) - mean)**2
    end do
    sd = sqrt(sd / (size(values) - 1))
  end function

  ! RDML Consortium, rdmlpython, experiments/optical_calibrators, OC-1:
  ! the inclusive cycle-label window [15,29] measures raw fluorescence
  ! in instrument units. Other windows use the same formulas above.
  ! Each element represents one labelled reading and its acquisition flag.
  pure subroutine fluorescence_window_stats(cycles, values, acquired, first, last, n, mean, sd)
    integer, intent(in) :: cycles(:), first, last
    real(real64), intent(in) :: values(size(cycles))
    logical, intent(in) :: acquired(size(cycles))
    integer, intent(out) :: n
    real(real64), intent(out) :: mean, sd
    real(real64) :: valid(size(cycles))
    integer :: i

    n = 0
    do i = 1, size(cycles)
      if (cycles(i) < first .or. cycles(i) > last .or. .not. acquired(i)) cycle
      if (.not. ieee_is_finite(values(i))) cycle
      n = n + 1
      valid(n) = values(i)
    end do
    mean = arithmetic_mean(valid(:n))
    sd = sample_sd(valid(:n), mean)
  end subroutine
end module
