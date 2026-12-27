cmake_minimum_required(VERSION 3.20)
project(MISSY_CATRINA LANGUAGES Fortran)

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
    foreach(check IN ITEMS profile_codec_check cq_variation_check ui_display_check well_command_check)
      add_executable(${check} tests/${check}.f90)
      target_link_libraries(${check} PRIVATE missy_native)
      # The demo replay creates a full-run temporary. Reserve stack space on
      # MinGW for this test only, without changing browser memory or host limits.
      if(MINGW AND check STREQUAL "cq_variation_check")
        target_link_options(${check} PRIVATE "-Wl,--stack,67108864")
      endif()
      if(check STREQUAL "well_command_check")
        target_compile_options(${check} PRIVATE -ffpe-trap=invalid,zero,overflow)
      endif()
      add_test(NAME ${check} COMMAND ${check})
    endforeach()
  endif()
  return()
endif()

add_library(missy_native SHARED
  fortran/r2_browser.f90
  fortran/r2_font.f90
  fortran/r2_framebuffer.f90
  fortran/native_model.f90
  fortran/profile_codec.f90
  fortran/native_io.f90
  fortran/package_digest.f90
  fortran/run_sidecars.f90
  fortran/sensor_tables.f90
  fortran/therapy_model.f90
  fortran/optical_qc.f90
  fortran/literature_demos.f90
  fortran/therapy_io.f90
  fortran/research_qc.f90
  fortran/anatomy_mesh.f90
  fortran/anatomy_systems.f90
  fortran/cell_mesh.f90
  fortran/pmhc_9pkv.f90
  fortran/prame_scene.f90
  fortran/native_structure.f90
  fortran/native_molecule_view.f90
  fortran/pcr_md.f90
  fortran/catrina_references.f90
  fortran/native_ui.f90
  fortran/history_archive.f90
)
set_target_properties(missy_native PROPERTIES OUTPUT_NAME r2)
set_target_properties(missy_native PROPERTIES
  Fortran_MODULE_DIRECTORY "${CMAKE_CURRENT_BINARY_DIR}/modules")
target_include_directories(missy_native PUBLIC "${CMAKE_CURRENT_BINARY_DIR}/modules")

include(CTest)
if(BUILD_TESTING)
  find_package(Python3 COMPONENTS Interpreter REQUIRED)
  add_executable(chapter_cue_check tests/chapter_cue_check.f90)
  add_executable(story_pick_check tests/story_pick_check.f90)
  target_link_libraries(story_pick_check PRIVATE missy_native)
  add_test(NAME story_pick_check COMMAND story_pick_check)
  add_test(NAME chapter_cue_binding COMMAND "${Python3_EXECUTABLE}"
    "${CMAKE_CURRENT_SOURCE_DIR}/tests/chapter_cue_regression.py"
    "$<TARGET_FILE:chapter_cue_check>" "${CMAKE_CURRENT_SOURCE_DIR}/media")
  add_test(NAME catrina_rdmlt_native
    COMMAND "${Python3_EXECUTABLE}" "${CMAKE_CURRENT_SOURCE_DIR}/tests/rdmlt_native.py"
            "$<TARGET_FILE:missy_native>")
  add_executable(catrina_native_check tests/catrina_native_check.f90)
  target_link_libraries(catrina_native_check PRIVATE missy_native)
  add_test(NAME catrina_native_check COMMAND catrina_native_check)
  add_executable(pmhc_structure_check tests/pmhc_structure_check.f90)
  target_link_libraries(pmhc_structure_check PRIVATE missy_native)
  add_test(NAME pmhc_structure_check COMMAND pmhc_structure_check)
  add_executable(cell_lighting_check tests/cell_lighting_check.f90)
  target_link_libraries(cell_lighting_check PRIVATE missy_native)
  add_test(NAME cell_lighting_check COMMAND cell_lighting_check)
  add_executable(prame_delta_ct_check tests/prame_delta_ct_check.f90)
  target_link_libraries(prame_delta_ct_check PRIVATE missy_native)
  add_test(NAME prame_delta_ct_check COMMAND prame_delta_ct_check)
  # Stage the shipped scenarios and synthetic optical controls in the build tree.
  file(COPY examples/custom-matrix/ DESTINATION "${CMAKE_CURRENT_BINARY_DIR}/test-output/custom-matrix"
       FILES_MATCHING PATTERN "*.json")
  file(COPY examples/r17-mixed-panel.json DESTINATION "${CMAKE_CURRENT_BINARY_DIR}/examples")
  file(COPY tests/fixtures/ DESTINATION "${CMAKE_CURRENT_BINARY_DIR}/test-output")
  add_executable(capacity_notice tests/capacity_notice.f90)
  target_link_libraries(capacity_notice PRIVATE missy_native)
  add_test(NAME capacity_notice COMMAND capacity_notice)
  add_executable(custom_matrix_check tests/custom_matrix_check.f90)
  target_link_libraries(custom_matrix_check PRIVATE missy_native)
  add_test(NAME custom_matrix_check COMMAND custom_matrix_check)
  add_executable(ui_display_check tests/ui_display_check.f90)
  target_link_libraries(ui_display_check PRIVATE missy_native)
  add_test(NAME ui_display_check COMMAND ui_display_check)
  add_executable(well_command_check tests/well_command_check.f90)
  target_compile_options(well_command_check PRIVATE -ffpe-trap=invalid,zero,overflow)
  target_link_libraries(well_command_check PRIVATE missy_native)
  add_test(NAME well_command_check COMMAND well_command_check)
  add_executable(cq_variation_check tests/cq_variation_check.f90)
  target_link_libraries(cq_variation_check PRIVATE missy_native)
  add_test(NAME cq_variation_check COMMAND cq_variation_check)
endif()
