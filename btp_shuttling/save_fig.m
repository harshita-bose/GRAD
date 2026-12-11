function save_fig(fig, fname)
%SAVE_FIG  Save a figure as PNG at 300 dpi. The figure stays open on screen when
%   figures are visible; it is closed only when running headless.
set(fig, 'PaperPositionMode', 'auto');
print(fig, fname, '-dpng', '-r300');
fprintf('  saved %s\n', fname);
if strcmp(get(fig, 'Visible'), 'off')
    close(fig);
end
end
