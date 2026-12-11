function tau = bb_smooth_clock(t, T0, Tr)
%BB_SMOOTH_CLOCK  Pulse clock with sin^2 ramps of the sweep rate (length Tr) at both ends.
%   dtau/dt rises 0 -> 1 as sin^2 over Tr, stays 1, falls 1 -> 0 over the last Tr.
%   Total duration T0 + Tr; tau runs from 0 to T0.
Ttot = T0 + Tr;
ramp = @(u) u/2 - Tr/(2*pi)*sin(pi*u/Tr);
tau = Tr/2 + (t - Tr);
s1 = t < Tr;          tau(s1) = ramp(t(s1));
s2 = t > Ttot - Tr;   tau(s2) = T0 - ramp(Ttot - t(s2));
end
