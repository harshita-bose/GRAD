function save_csv(fname, header, M)
%SAVE_CSV  Write numeric matrix M to CSV with a header row (cell array of names).
fid = fopen(fname, 'w');
fprintf(fid, '%s', header{1});
fprintf(fid, ',%s', header{2:end});
fprintf(fid, '\n');
fmt = [repmat('%.10g,', 1, size(M,2)-1), '%.10g\n'];
fprintf(fid, fmt, M.');
fclose(fid);
end
