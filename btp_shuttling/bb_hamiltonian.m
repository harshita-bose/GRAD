function H = bb_hamiltonian(ep, tc, E)
%BB_HAMILTONIAN  Buonacorsi et al. (2020) Eq. 2, basis {L g, L e, R g, R e}.
%   ep = detuning eps_L - eps_R, tc = tunnel coupling, E = orbital gap (same units).
H = [ ep/2   0         tc      tc
      0      ep/2+E    tc      tc
      tc     tc       -ep/2    0
      tc     tc        0      -ep/2+E ];
end
