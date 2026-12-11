function psi0 = ground_state(c, xc, l0)
%GROUND_STATE  Analytic Gaussian ground state centred at xc, normalised on the grid.
if nargin < 3, l0 = c.l0; end
psi0 = exp(-(c.x - xc).^2/(2*l0^2));
psi0 = psi0/sqrt(sum(abs(psi0).^2)*c.dx);
end
