function x = traj_sin2(t, T, L)
%TRAJ_SIN2  Position for sin^2 velocity ramps of length tau = T/5 at both ends,
%   cruise speed vmax = L/(T - tau); x goes from -L/2 to +L/2.
tau  = T/5;
vmax = L/(T - tau);
ramp = @(u) vmax*(u/2 - tau/(2*pi)*sin(pi*u/tau));    % distance covered in a ramp
x = -L/2 + vmax*(tau/2 + (t - tau));                   % cruise
s1 = t < tau;      x(s1) = -L/2 + ramp(t(s1));
s2 = t > T - tau;  x(s2) =  L/2 - ramp(T - t(s2));
end
