function save_fig(fig, fname)
%SAVE_FIG  Save a figure as PNG at 300 dpi and check that the file can be read back.
%   MATLAB (R2020a or later): exportgraphics. Older MATLAB or GNU Octave: print.
%   If the PNG cannot be read back, it is rewritten through getframe + imwrite.
%   The figure stays open on screen when figures are visible; it is closed only
%   when running headless.
isOctave = exist('OCTAVE_VERSION', 'builtin') ~= 0;
if ~isOctave
    try
        theme(fig, 'light');           % R2025a+: force light theme for this figure
    catch
    end
end
drawnow;
if ~isOctave && exist('exportgraphics', 'file')
    exportgraphics(fig, fname, 'Resolution', 300, 'BackgroundColor', 'white');
else
    set(fig, 'PaperPositionMode', 'auto');
    print(fig, fname, '-dpng', '-r300');
end
ok = true;
try
    imfinfo(fname);
catch
    ok = false;
end
if ~ok
    fr = getframe(fig);
    imwrite(fr.cdata, fname, 'png');
    fprintf('  (PNG rewritten via getframe/imwrite)\n');
end
fprintf('  saved %s\n', fname);
if strcmp(get(fig, 'Visible'), 'off')
    close(fig);
end
end
