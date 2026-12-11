%PROG2_MOVING_DOT  Program 2: electron in the moving dot, sudden start/stop (Figures 5-12).
clear; close all;
outdir = setup_output();
logf = fullfile(outdir, 'prog2_log.txt'); if exist(logf, 'file'), delete(logf); end
diary(logf); diary on;
fprintf('==== Program 2: electron in the moving dot ====\n');

c  = phys_constants();
v  = 100;  T = c.L/v;  dt = 1e-15;
x0fun = @(t) c.xstart + v*t;
E0 = 0.5*c.hw0/c.meV;                 % 1 meV
a  = c.m*v^2/c.hw0;                   % m* v^2 / hbar w0

tic;
out = shuttle_propagate(c, x0fun, T, dt, 100, 100);   % diagnostics every 0.1 ps
fprintf('Main run: Nt = %d steps, dt = %.4g fs, %.1f s\n', out.Nt, out.dt*1e15, toc);
t   = out.t;  tps = t*1e12;  x0 = out.x0;
xnm = c.x*1e9;

% ---------- checks at t = 0 ----------
psi0  = ground_state(c, c.xstart);
rho0  = abs(psi0).^2;
V0    = 0.5*c.m*c.w0^2*(c.x - c.xstart).^2/c.meV;
print_check('E(0) (meV)', out.E(1), '1.0000 meV', '%.6f');
print_check('peak |psi(x,0)|^2 (1/m)', max(rho0), '3.984e7 1/m');
print_check('max |N(t) - 1|', max(abs(out.norm - 1)), '< 1e-9 throughout');

% ---------- Fig 5 ----------
fig = figure('Visible', fig_visible());
[ax, h1, h2] = plotyy(xnm, rho0, xnm, V0);
set(h1, 'LineWidth', 1.5); set(h2, 'LineWidth', 1.5);
xlabel(ax(1), 'x (nm)'); ylabel(ax(1), '|\psi(x,0)|^2 (m^{-1})'); ylabel(ax(2), 'V(x,0) (meV)');
set(ax, 'XLim', [-120 120]); set(ax(2), 'YLim', [0 20]);
title('Initial state and potential');
save_fig(fig, fullfile(outdir, 'fig05_initial_state.png'));
save_csv(fullfile(outdir, 'fig05_initial_state.csv'), {'x_nm','rho_per_m','V_meV'}, [xnm, rho0, V0]);

% ---------- Fig 6: |psi|^2 at five times ----------
tf = [0, T/4, T/2, 3*T/4, T];
fig = figure('Visible', fig_visible()); hold on;
R = zeros(c.N, numel(tf)); lab = cell(1, numel(tf));
for j = 1:numel(tf)
    [~, idx] = min(abs(out.tsnap - tf(j)));
    R(:,j) = out.snap(:, idx);
    plot(xnm, R(:,j), 'LineWidth', 1.5);
    lab{j} = sprintf('t = %g ps', out.tsnap(idx)*1e12);
end
hold off; grid on; box on; xlim([-60 60]);
xlabel('x (nm)'); ylabel('|\psi(x,t)|^2 (m^{-1})'); legend(lab, 'Location', 'northwest');
title('Probability density during transport, v = 100 m/s');
save_fig(fig, fullfile(outdir, 'fig06_density_snapshots.png'));
save_csv(fullfile(outdir, 'fig06_density_snapshots.csv'), ...
    {'x_nm','rho_t0','rho_tT4','rho_tT2','rho_t3T4','rho_tT'}, [xnm, R]);

% ---------- Fig 7: space-time map ----------
sel = abs(xnm) <= 60;
fig = figure('Visible', fig_visible());
imagesc(out.tsnap*1e12, xnm(sel), out.snap(sel,:)); axis xy;
cb = colorbar; ylabel(cb, '|\psi|^2 (m^{-1})');
hold on; plot(tps, x0*1e9, 'w--', 'LineWidth', 1); hold off;
xlabel('t (ps)'); ylabel('x (nm)'); title('|\psi(x,t)|^2 with x_0(t)');
save_fig(fig, fullfile(outdir, 'fig07_density_spacetime.png'));
ks = 1:20:numel(out.tsnap);                   % CSV every 2 ps
xs = find(sel);
[TT, XX] = meshgrid(out.tsnap(ks)*1e12, xnm(xs));
Rm = out.snap(xs, ks);
save_csv(fullfile(outdir, 'fig07_density_spacetime.csv'), {'t_ps','x_nm','rho_per_m'}, [TT(:), XX(:), Rm(:)]);

% ---------- Fig 8: <x>(t) and x0(t) ----------
fig = figure('Visible', fig_visible());
plot(tps, out.xmean*1e9, 'LineWidth', 2); hold on;
plot(tps, x0*1e9, 'k--', 'LineWidth', 1); hold off; grid on;
xlabel('t (ps)'); ylabel('position (nm)'); legend('<x>(t)', 'x_0(t)', 'Location', 'northwest');
title('Mean position follows the dot');
save_fig(fig, fullfile(outdir, 'fig08_mean_position.png'));
save_csv(fullfile(outdir, 'fig08_mean_position.csv'), {'t_ps','xmean_nm','x0_nm'}, [tps, out.xmean*1e9, x0*1e9]);

% exact curves on dense grid for the zoom panels
td  = linspace(0, T, 300001)';
dxe = @(tt) -(v/c.w0)*sin(c.w0*tt);
pe  = @(tt) -expm1(-a*(1 - cos(c.w0*tt)));
ee  = @(tt) c.m*v^2*(1 - cos(c.w0*tt))/c.meV;

% ---------- Fig 9: Delta x ----------
dx = out.xmean - x0;
fig = figure('Visible', fig_visible(), 'Position', [100 100 700 850]);
subplot(2,1,1);
plot(tps, dx*1e12, 'b-', 'LineWidth', 0.5); hold on; plot(td*1e12, dxe(td)*1e12, 'r-', 'LineWidth', 0.3); hold off;
grid on; xlabel('t (ps)'); ylabel('\Deltax (pm)'); legend('simulation', 'exact -(v/\omega_0)sin\omega_0t');
title('\Deltax(t) = <x> - x_0(t)');
subplot(2,1,2); zz = td <= 10e-12; zs = tps <= 10;
plot(td(zz)*1e12, dxe(td(zz))*1e12, 'r-', 'LineWidth', 1.5); hold on; plot(tps(zs), dx(zs)*1e12, 'bo', 'MarkerSize', 4); hold off;
grid on; xlabel('t (ps)'); ylabel('\Deltax (pm)'); legend('exact', 'simulation'); title('zoom: first 10 ps');
save_fig(fig, fullfile(outdir, 'fig09_displacement.png'));
save_csv(fullfile(outdir, 'fig09_displacement.csv'), {'t_ps','dx_sim_pm','dx_exact_pm'}, [tps, dx*1e12, dxe(t)*1e12]);
print_check('max |dx| (nm)', max(abs(dx))*1e9, sprintf('0.0329 nm (v/w0 = %.4f nm)', v/c.w0*1e9));
up  = find(dx(1:end-1) < 0 & dx(2:end) >= 0);            % upward zero crossings
tz  = t(up) - dx(up).*(t(up+1)-t(up))./(dx(up+1)-dx(up));
print_check('oscillation period of dx (ps)', mean(diff(tz))*1e12, '2.07 ps');
print_check('max |dx_sim - dx_exact| (nm)', max(abs(dx - dxe(t)))*1e9, '<< 0.0329 nm');
pfit = polyfit(t, dx - dxe(t), 1);
print_check('drift of dx - dx_exact (nm per 600 ps)', pfit(1)*T*1e9, 'no drift (~0)');

% ---------- Fig 10: 1 - P0 ----------
q = 1 - out.P0;
fig = figure('Visible', fig_visible(), 'Position', [100 100 700 850]);
subplot(2,1,1);
semilogy(td*1e12, pe(td), 'r-', 'LineWidth', 0.3); hold on;
pos = q > 0; semilogy(tps(pos), q(pos), 'b.', 'MarkerSize', 3); hold off;
grid on; ylim([1e-10 1e-4]); xlabel('t (ps)'); ylabel('1 - P_0(t)');
legend('exact', 'simulation', 'Location', 'southeast'); title('Excitation out of the instantaneous ground state');
subplot(2,1,2); zs2 = zs & pos;
semilogy(td(zz)*1e12, pe(td(zz)), 'r-', 'LineWidth', 1.5); hold on; semilogy(tps(zs2), q(zs2), 'bo', 'MarkerSize', 4); hold off;
grid on; ylim([1e-10 1e-4]); xlabel('t (ps)'); ylabel('1 - P_0(t)'); legend('exact', 'simulation', 'Location', 'southeast'); title('zoom: first 10 ps');
save_fig(fig, fullfile(outdir, 'fig10_ground_state_loss.png'));
save_csv(fullfile(outdir, 'fig10_ground_state_loss.csv'), {'t_ps','one_minus_P0_sim','one_minus_P0_exact'}, [tps, q, pe(t)]);
print_check('max (1 - P0)', max(q), sprintf('1.08e-5 (exact 2a = %.4g)', -expm1(-2*a)));

% ---------- Fig 11: E - E0 ----------
dE = out.E - E0;
fig = figure('Visible', fig_visible(), 'Position', [100 100 700 850]);
subplot(2,1,1);
plot(td*1e12, ee(td), 'r-', 'LineWidth', 0.3); hold on; plot(tps, dE, 'b.', 'MarkerSize', 3); hold off;
grid on; xlabel('t (ps)'); ylabel('E(t) - E_0 (meV)'); legend('exact m^*v^2(1-cos\omega_0t)', 'simulation');
title('Energy absorbed from the moving dot');
subplot(2,1,2);
plot(td(zz)*1e12, ee(td(zz)), 'r-', 'LineWidth', 1.5); hold on; plot(tps(zs), dE(zs), 'bo', 'MarkerSize', 4); hold off;
grid on; xlabel('t (ps)'); ylabel('E(t) - E_0 (meV)'); legend('exact', 'simulation'); title('zoom: first 10 ps');
save_fig(fig, fullfile(outdir, 'fig11_energy.png'));
save_csv(fullfile(outdir, 'fig11_energy.csv'), {'t_ps','E_minus_E0_sim_meV','E_minus_E0_exact_meV'}, [tps, dE, ee(t)]);
print_check('max (E - E0) (meV)', max(dE), sprintf('2.16e-5 meV (exact 2 m*v^2 = %.4g)', 2*c.m*v^2/c.meV));
print_check('final 1 - F at 100 m/s, dt = 1 fs', out.infid, sprintf('2.47e-6 (exact %.4g)', infid_sudden_exact(c, v, c.L)));

% ---------- Fig 12: final infidelity vs velocity ----------
vs = [20 50 100 150 200 250 300];
expect = [1.577e-7 1.905e-6 2.470e-6 2.343e-5 2.630e-6 2.650e-6 5.785e-5];
sim = zeros(size(vs)); ex = infid_sudden_exact(c, vs, c.L);
fprintf('Fig. 12 runs (dt = 2 fs):\n');
fprintf('  v (m/s)  T (ps)   1-F sim      1-F exact    spec        rel.diff\n');
for j = 1:numel(vs)
    r = shuttle_propagate(c, @(tt) c.xstart + vs(j)*tt, c.L/vs(j), 2e-15);
    sim(j) = r.infid;
    fprintf('  %6g  %7.1f   %.4e   %.4e   %.3e   %+.2f%%\n', vs(j), c.L/vs(j)*1e12, sim(j), ex(j), expect(j), 100*(sim(j)-ex(j))/ex(j));
    print_check(sprintf('Fig12 1-F sim at %g m/s', vs(j)), sim(j), sprintf('%.4g (within ~2%%)', expect(j)));
end
vd = linspace(10, 300, 1000)';
exd = infid_sudden_exact(c, vd, c.L);
fig = figure('Visible', fig_visible());
semilogy(vd, exd, 'r-', 'LineWidth', 1); hold on;
semilogy(vs, sim, 'bo', 'MarkerSize', 8, 'LineWidth', 1.5); hold off; grid on;
xlabel('v (m/s)'); ylabel('1 - F'); legend('exact', 'split-step simulation', 'Location', 'southeast');
title('Final infidelity, sudden start/stop, L = 60 nm');
save_fig(fig, fullfile(outdir, 'fig12_infidelity_vs_velocity.png'));
save_csv(fullfile(outdir, 'fig12_infidelity_vs_velocity_points.csv'), {'v_mps','T_ps','infid_sim','infid_exact'}, ...
    [vs', c.L./vs'*1e12, sim', ex']);
save_csv(fullfile(outdir, 'fig12_infidelity_vs_velocity.csv'), {'v_mps','infid_exact'}, [vd, exd]);

fprintf('Program 2 done.\n');
diary off;
