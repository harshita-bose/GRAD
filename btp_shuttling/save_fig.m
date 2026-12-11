function save_fig(fig, fname)
%SAVE_FIG  Save a figure as PNG at 300 dpi.
set(fig, 'PaperPositionMode', 'auto');
print(fig, fname, '-dpng', '-r300');
close(fig);
end
