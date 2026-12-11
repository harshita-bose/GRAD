function r = infid_sudden_exact(c, v, L, w0)
%INFID_SUDDEN_EXACT  Exact 1 - F for sudden start/stop at speed v over length L:
%   1 - F = 1 - exp[-(m* v^2 / 2 hbar w0) |1 - exp(i w0 T)|^2],  T = L/v.
if nargin < 4, w0 = c.w0; end
T  = L./v;
a2 = (c.m*v.^2/(2*c.hbar*w0)).*abs(1 - exp(1i*w0*T)).^2;
r = -expm1(-a2);
end
