function infid = bb_propagate(epfun, T, dt_target, tc, E, hbar_ueV, ep0, ep1)
%BB_PROPAGATE  Propagate the 4-level double dot along eps(t) (ueV), t in [0, T].
%   Each step: diagonalise H at the mid-step detuning and apply exp(-i E_k dt/hbar).
%   Returns 1 - F, the loss from the ground state at the final detuning ep1.
Nt = ceil(T/dt_target);
dt = T/Nt;
epmid = epfun(((0:Nt-1)' + 0.5)*dt);
[~, V0] = bb_eig(ep0, tc, E);
psi = V0(:,1);
for n = 1:Nt
    [Ev, V] = bb_eig(epmid(n), tc, E);
    psi = V*(exp(-1i*Ev*dt/hbar_ueV).*(V'*psi));
end
[~, V1] = bb_eig(ep1, tc, E);
infid = 1 - abs(V1(:,1)'*psi)^2;
end
