cmake_minimum_required(VERSION 3.20)
project(MISSY_R2 LANGUAGES Fortran)

if(NOT CMAKE_Fortran_COMPILER_ID STREQUAL "GNU")
  message(FATAL_ERROR "The checked native build requires GNU Fortran.")
endif()

# Keep these flags on the library and on the regression executables.
add_compile_options(
  -std=f2018 -Wall -Wextra -fcheck=all -ffree-line-length-none
  -fmax-array-constructor=1000000 -fno-fast-math -ffp-contract=off
)
# The participant archive stores the shipping modules beside this file.
# Build precisely the manifest list with a native host stub where required.
if(EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/wasm-product.json" AND NOT IS_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/fortran")
  file(READ "${CMAKE_CURRENT_SOURCE_DIR}/wasm-product.json" product)
  set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS wasm-product.json)
  string(JSON module_count LENGTH "${product}" modules)
  math(EXPR last_module "${module_count} - 1")
  set(sources "")
  foreach(index RANGE ${last_module})
    string(JSON source GET "${product}" modules ${index})
    if(source STREQUAL "native_sys_wasm")
      set(source "native_sys_gnu")
    endif()
    list(APPEND sources "${source}.f90")
  endforeach()
  add_library(missy_native STATIC ${sources})
  include(CTest)
  if(BUILD_TESTING)
    foreach(check IN ITEMS profile_codec_check variation_check ui_display_check voice_command_check catalogue_audio_check archive_precision_check)
      add_executable(${check} tests/${check}.f90)
      target_link_libraries(${check} PRIVATE missy_native)
      if(check STREQUAL "well_command_check")
        target_compile_options(${check} PRIVATE -ffpe-trap=invalid,zero,overflow)
      endif()
      add_test(NAME ${check} COMMAND ${check})
    endforeach()
  endif()
  return()
endif()

add_library(missy_native SHARED
  fortran/r2_math.f90
  fortran/r2_chemistry.f90
  fortran/r2_thermal.f90
  fortran/r2_monitor.f90
  fortran/r2_statistics.f90
  fortran/r2_lab_comparison.f90
  fortran/r2_analysis.f90
  fortran/r2_optics.f90
  fortran/r2_oligo.f90
  fortran/r2_browser.f90
  fortran/r2_font.f90
  fortran/r2_framebuffer.f90
  fortran/json_fortran_browser_strings.f90
  fortran/stdlib_browser_stats.f90
  fortran/native_scenarios.f90
  fortran/native_model.f90
  fortran/native_codec.f90
  fortran/profile_codec.f90
  fortran/native_io.f90
  fortran/native_rdmlt.f90
  fortran/native_references.f90
  fortran/native_structure.f90
  fortran/native_anim.f90
  fortran/native_circuit.f90
  fortran/native_schematic.f90
  fortran/native_theatre.f90
  fortran/native_parts.f90
  fortran/native_sys_gnu.f90
  fortran/native_audio_data.f90
  fortran/native_audio.f90
  fortran/native_ui.f90
)
set_target_properties(missy_native PROPERTIES OUTPUT_NAME r2)
set_target_properties(missy_native PROPERTIES
  Fortran_MODULE_DIRECTORY "${CMAKE_CURRENT_BINARY_DIR}/modules")
target_include_directories(missy_native PUBLIC "${CMAKE_CURRENT_BINARY_DIR}/modules")

include(CTest)
if(BUILD_TESTING)
  file(MAKE_DIRECTORY "${CMAKE_CURRENT_BINARY_DIR}/test-output")
  foreach(check IN ITEMS profile_codec_check ui_display_check variation_check six_replicates lab_comparison_check upgrade_check observatory_check readout_inventory visual_pick_check board_examination_check)
    add_executable(${check} tests/${check}.f90)
    target_link_libraries(${check} PRIVATE missy_native)
    add_test(NAME ${check} COMMAND ${check})
  endforeach()
  add_executable(archive_roundtrip tests/archive_roundtrip.f90)
  target_link_libraries(archive_roundtrip PRIVATE missy_native)
  add_test(NAME archive_roundtrip COMMAND archive_roundtrip "${CMAKE_CURRENT_SOURCE_DIR}/examples/10-asymmetric-matrix.rdmlt")
  add_executable(oc1_baseline tests/oc1_baseline.f90)
  target_link_libraries(oc1_baseline PRIVATE missy_native)
  set(oc1_fixture "${CMAKE_CURRENT_SOURCE_DIR}/tests/oc1_fluorescence.txt")
  add_test(NAME oc1_baseline COMMAND oc1_baseline "${oc1_fixture}")

  # Standalone copies use the measured fixture. In the development workspace
  # CTest also reproduces every fixture row from the two pinned originals.
  set(OC1_REFERENCE_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../../references/public" CACHE PATH
      "Directory containing the OC-1 RDML and TSV sources")
  if(EXISTS "${OC1_REFERENCE_DIR}/experiment_OC_1.rdml" OR
     EXISTS "${OC1_REFERENCE_DIR}/experiment_OC_1_mean_fluor.tsv")
    find_package(Python3 REQUIRED COMPONENTS Interpreter)
    add_test(NAME oc1_source_check COMMAND "${Python3_EXECUTABLE}"
      "${CMAKE_CURRENT_SOURCE_DIR}/tests/extract_oc1.py" "${OC1_REFERENCE_DIR}" --check "${oc1_fixture}")
  endif()
  find_package(Python3 REQUIRED COMPONENTS Interpreter)
  add_test(NAME chapter_thermal COMMAND "${Python3_EXECUTABLE}"
           "${CMAKE_CURRENT_SOURCE_DIR}/tests/chapter_thermal.py" $<TARGET_FILE:missy_native>)
  add_test(NAME archive_repacked COMMAND "${Python3_EXECUTABLE}"
    "${CMAKE_CURRENT_SOURCE_DIR}/tests/archive_repacked.py" $<TARGET_FILE:archive_roundtrip>
    "${CMAKE_CURRENT_SOURCE_DIR}/examples/10-asymmetric-matrix.rdmlt")
  set(vermeulen_test "${CMAKE_CURRENT_SOURCE_DIR}/tests/vermeulen_curves.py")
  add_test(NAME single_concentration COMMAND "${Python3_EXECUTABLE}"
           "${vermeulen_test}" $<TARGET_FILE:missy_native>)
  set(vermeulen_dir "${OC1_REFERENCE_DIR}/vermeulen")
  if(EXISTS "${vermeulen_dir}/data_vermeulen_std_150000_15.rdml")
    add_test(NAME vermeulen_curves COMMAND "${Python3_EXECUTABLE}"
             "${vermeulen_test}" $<TARGET_FILE:missy_native> --source "${vermeulen_dir}")
  endif()
endif()
