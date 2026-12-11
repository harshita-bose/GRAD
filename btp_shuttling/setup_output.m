function outdir = setup_output()
%SETUP_OUTPUT  Create the output folder next to the programs and return its path.
here   = fileparts(mfilename('fullpath'));
outdir = fullfile(here, 'output');
if ~exist(outdir, 'dir'), mkdir(outdir); end
fprintf('Figures and CSVs are saved in: %s\n', outdir);
if exist('OCTAVE_VERSION', 'builtin')
    warning('off', 'all');
    graphics_toolkit('gnuplot');   % headless-safe in GNU Octave
end
end
