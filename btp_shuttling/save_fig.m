function save_fig(fig, fname)
%SAVE_FIG  Save a figure as PNG at 300 dpi and check that the file can be read back.
%   Tries, in order: exportgraphics (MATLAB R2020a+), print, getframe + imwrite.
%   If one method fails, the next is used, so a single export problem does not
%   stop the program. The figure stays open on screen when figures are visible;
%   it is closed only when running headless.
isOctave = exist('OCTAVE_VERSION', 'builtin') ~= 0;
if ~ishandle(fig)
    fprintf('  WARNING: figure for %s was closed before it could be saved; skipped.\n', fname);
    return;
end
if ~isOctave
    try
        theme(fig, 'light');           % R2025a+: force light theme for this figure
    catch
    end
end
drawnow;
ok = false;
if ~isOctave && exist('exportgraphics', 'file')
    try
        exportgraphics(fig, fname, 'Resolution', 300, 'BackgroundColor', 'white');
        ok = png_readable(fname);
    catch err
        fprintf('  (exportgraphics failed: %s; trying print)\n', err.message);
    end
end
if ~ok
    try
        set(fig, 'PaperPositionMode', 'auto', 'InvertHardcopy', 'off', 'Color', 'w');
        print(fig, fname, '-dpng', '-r300');
        ok = png_readable(fname);
    catch err
        fprintf('  (print failed: %s; trying getframe)\n', err.message);
    end
end
if ~ok
    fr = getframe(fig);
    imwrite(fr.cdata, fname, 'png');
    fprintf('  (PNG written via getframe/imwrite)\n');
end
fprintf('  saved %s\n', fname);
if strcmp(get(fig, 'Visible'), 'off')
    close(fig);
end
end

function ok = png_readable(fname)
ok = true;
try
    imfinfo(fname);
catch
    ok = false;
end
end
