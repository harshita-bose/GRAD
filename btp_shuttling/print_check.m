function print_check(name, value, expected, fmt)
%PRINT_CHECK  Print a check line: CHECK name: value (expected value)
if nargin < 4, fmt = '%.4g'; end
if ischar(value), vs = value; else, vs = sprintf(fmt, value); end
fprintf('CHECK %s: %s (expected %s)\n', name, vs, expected);
end
