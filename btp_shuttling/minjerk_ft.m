function I = minjerk_ft(theta)
%MINJERK_FT  I(theta) = int_0^1 q(s) exp(i theta s) ds, q(s) = 60s - 180s^2 + 120s^3,
%   the dimensionless acceleration of the minimum-jerk trajectory
%   x0 = -L/2 + L(10s^3 - 15s^4 + 6s^5)  (so  int_0^T a e^{i w t} dt = (L/T) I(w T)).
%   Exact closed form by repeated integration by parts; trapz fallback for small theta.
I  = zeros(size(theta));
q1 = [0 60 360 720];       % q, q', q'', q''' at s = 1
q0 = [0 60 -360 720];      % ... at s = 0
big = abs(theta) >= 2;
th  = theta(big);
acc = zeros(size(th));
for k = 0:3
    acc = acc + (-1)^k*(q1(k+1)*exp(1i*th) - q0(k+1))./(1i*th).^(k+1);
end
I(big) = acc;
s = linspace(0, 1, 4001);
q = 60*s - 180*s.^2 + 120*s.^3;
for j = find(~big(:))'
    I(j) = trapz(s, q.*exp(1i*theta(j)*s));
end
end
