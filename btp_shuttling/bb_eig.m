function [Ev, V] = bb_eig(ep, tc, E)
%BB_EIG  Sorted eigenvalues (ascending) and eigenvectors of the double-dot Hamiltonian.
[V, D] = eig(bb_hamiltonian(ep, tc, E));
[Ev, idx] = sort(diag(D));
V = V(:, idx);
end
