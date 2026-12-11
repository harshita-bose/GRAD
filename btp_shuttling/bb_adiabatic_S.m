function S = bb_adiabatic_S(epgrid, tc, E, hbar_ueV)
%BB_ADIABATIC_S  S(eps) = sum_{m>=1} hbar |<m|dH/deps|0>| / (E_m - E_0)^2  (s per ueV).
%   Energies in ueV, hbar in ueV*s. dH/deps = diag(1/2, 1/2, -1/2, -1/2).
dH = diag([0.5 0.5 -0.5 -0.5]);
S  = zeros(size(epgrid));
for j = 1:numel(epgrid)
    [Ev, V] = bb_eig(epgrid(j), tc, E);
    M = V(:,2:4)'*dH*V(:,1);
    S(j) = sum(hbar_ueV*abs(M)./(Ev(2:4) - Ev(1)).^2);
end
end
