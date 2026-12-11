function out = shuttle_propagate(c, x0fun, T, dt_target, store_every, snap_every)
%SHUTTLE_PROPAGATE  Split-step (Strang) propagation of an electron in the moving
%   harmonic dot V(x,t) = 1/2 m* w0^2 [x - x0(t)]^2, from t = 0 to t = T.
%
%   x0fun       function handle, x0(t) in metres (vectorised in t)
%   T           total transport time (s)
%   dt_target   requested time step (s); Nt = ceil(T/dt), then dt = T/Nt
%   store_every store diagnostics every this many steps (0 = only final)
%   snap_every  store |psi|^2 every this many steps (0 = none)
%
%   out.infid   final 1 - F = 1 - |<psi0(x; x0(T)) | psi(T)>|^2
if nargin < 5, store_every = 0; end
if nargin < 6, snap_every  = 0; end

Nt = ceil(T/dt_target);
dt = T/Nt;

expK  = exp(-1i*c.hbar*c.k.^2*dt/(2*c.m));       % full kinetic step
cV    = -1i*0.5*c.m*c.w0^2*(dt/2)/c.hbar;         % half potential step factor
x0mid = x0fun(((0:Nt-1)' + 0.5)*dt);              % potential at mid-step

psi = ground_state(c, x0fun(0));

if store_every > 0
    ns = floor(Nt/store_every) + 1;
    out.t = zeros(ns,1); out.x0 = out.t; out.norm = out.t;
    out.xmean = out.t; out.E = out.t; out.P0 = out.t;
    d = wf_diagnostics(c, psi, x0fun(0));
    out.t(1) = 0; out.x0(1) = x0fun(0); out.norm(1) = d.norm;
    out.xmean(1) = d.xmean; out.E(1) = d.E; out.P0(1) = d.P0;
    is = 1;
end
if snap_every > 0
    nsn = floor(Nt/snap_every) + 1;
    out.snap   = zeros(c.N, nsn);
    out.tsnap  = zeros(nsn,1);
    out.snap(:,1) = abs(psi).^2;
    isn = 1;
end

for n = 1:Nt
    ph  = exp(cV*(c.x - x0mid(n)).^2);
    psi = ph.*psi;
    psi = ifft(expK.*fft(psi));
    psi = ph.*psi;
    if store_every > 0 && mod(n, store_every) == 0
        is = is + 1;
        t  = n*dt;
        xc = x0fun(t);
        d  = wf_diagnostics(c, psi, xc);
        out.t(is) = t; out.x0(is) = xc; out.norm(is) = d.norm;
        out.xmean(is) = d.xmean; out.E(is) = d.E; out.P0(is) = d.P0;
    end
    if snap_every > 0 && mod(n, snap_every) == 0
        isn = isn + 1;
        out.snap(:,isn) = abs(psi).^2;
        out.tsnap(isn)  = n*dt;
    end
end

psif = ground_state(c, x0fun(T));
out.infid = 1 - abs(sum(conj(psif).*psi)*c.dx)^2;
out.normf = sum(abs(psi).^2)*c.dx;
out.psi   = psi;
out.dt    = dt;
out.Nt    = Nt;
end
