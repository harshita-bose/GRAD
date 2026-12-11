function d = wf_diagnostics(c, psi, xc)
%WF_DIAGNOSTICS  Norm, <x>, energy (meV) and ground-state population P0 (Spec 0.8).
%   xc = current dot centre x0(t).
rho    = abs(psi).^2;
d.norm = sum(rho)*c.dx;
d.xmean = sum(c.x.*rho)*c.dx/d.norm;
psik   = fft(psi);
pk     = abs(psik).^2;
Ek     = sum(pk.*(c.hbar^2*c.k.^2/(2*c.m)))/sum(pk);
V      = 0.5*c.m*c.w0^2*(c.x - xc).^2;
EV     = sum(rho.*V)*c.dx;
d.E    = (Ek + EV)/c.meV;     % meV
psi0   = ground_state(c, xc);
d.P0   = abs(sum(conj(psi0).*psi)*c.dx)^2;
end
