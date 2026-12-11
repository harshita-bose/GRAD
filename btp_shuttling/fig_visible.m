function v = fig_visible()
%FIG_VISIBLE  'on' when figures can be shown on screen (MATLAB desktop or a display),
%   'off' when running headless (e.g. Octave or MATLAB with -nodisplay).
if exist('OCTAVE_VERSION', 'builtin')
    if isempty(getenv('DISPLAY')), v = 'off'; else, v = 'on'; end
elseif usejava('desktop') || feature('ShowFigureWindows')
    v = 'on';
else
    v = 'off';
end
end
