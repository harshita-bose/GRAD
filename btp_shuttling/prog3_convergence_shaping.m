%PROG3_CONVERGENCE_SHAPING  Program 3: solver convergence and trajectory shaping (Figs 13-14).
clear; close all;
outdir = setup_output();
logf = fullfile(outdir, 'prog3_log.txt'); if exist(logf, 'file'), delete(logf); end
diary(logf); diary on;
fprintf('==== Program 3: convergence and trajectory shaping ====\n');
c = phys_constants();
L = c.L;
pref = c.m/(2*c.hbar*c.w0);          % |alpha|^2 = pref*|int a e^{iwt} dt|^2

% =================== Fig 13: convergence ===================
v = 100; T = L/v;
dts = [20 10 5 2 1]*1e-15;
expect = [3.93e-6 2.80e-6 2.55e-6 2.48e-6 2.47e-6];
ex = infid_sudden_exact(c, v, L);
sim = zeros(size(dts));
fprintf('Fig. 13: sudden start/stop, v = 100 m/s, exact 1-F = %.6e\n', ex);
for j = 1:numel(dts)
    r = shuttle_propagate(c, @(t) c.xstart + v*t, T, dts(j));
    sim(j) = r.infid;
    print_check(sprintf('1-F at dt = %g fs', dts(j)*1e15), sim(j), sprintf('%.3g', expect(j)));
end
relerr = abs(sim - ex)/ex;
p = polyfit(log(dts), log(relerr), 1);
for j = 1:numel(dts)
    fprintf('  dt = %4g fs   relative error = %.3e\n', dts(j)*1e15, relerr(j));
end
print_check('convergence slope (log-log fit)', p(1), '~2 (second-order Strang)', '%.3f');
fig = figure('Visible', fig_visible());
loglog(dts*1e15, relerr, 'bo-', 'LineWidth', 1.5, 'MarkerSize', 8); hold on;
loglog(dts*1e15, relerr(end)*(dts/dts(end)).^2, 'k--'); hold off; grid on;
xlabel('\Deltat (fs)'); ylabel('|(1-F)_{sim} - (1-F)_{exact}| / (1-F)_{exact}');
legend(sprintf('simulation (fitted slope %.2f)', p(1)), 'slope 2 reference', 'Location', 'northwest');
title('Split-step convergence, v = 100 m/s');
save_fig(fig, fullfile(outdir, 'fig13_convergence.png'));
save_csv(fullfile(outdir, 'fig13_convergence.csv'), {'dt_fs','infid_sim','infid_exact','rel_error'}, ...
    [dts'*1e15, sim', ex*ones(numel(dts),1), relerr']);

% =================== Fig 14: trajectory shaping ===================
% Trajectories (t in [0,T], x0 from -L/2 to +L/2)
xsin2 = @(t, T) traj_sin2(t, T, L);
xmj   = @(t, T) -L/2 + L*(10*(t/T).^3 - 15*(t/T).^4 + 6*(t/T).^5);

vbar = linspace(10, 300, 1000)';
nint = 200000;
inf_sud = infid_sudden_exact(c, vbar, L);
inf_sin = zeros(size(vbar)); inf_mj = zeros(size(vbar));
tic;
for j = 1:numel(vbar)
    T  = L/vbar(j);
    t  = linspace(0, T, nint);
    ph = exp(1i*c.w0*t);
    % sin^2 velocity ramps: acceleration
    tau = T/5; vmax = L/(T - tau);
    a = zeros(size(t));
    s1 = t < tau;          a(s1) =  vmax*pi/(2*tau)*sin(pi*t(s1)/tau);
    s2 = t > T - tau;      a(s2) = -vmax*pi/(2*tau)*sin(pi*(t(s2) - (T - tau))/tau);
    inf_sin(j) = -expm1(-pref*abs(trapz(t, a.*ph))^2);
    % minimum jerk: acceleration
    s = t/T;
    a = L/T^2*(60*s - 180*s.^2 + 120*s.^3);
    inf_mj(j)  = -expm1(-pref*abs(trapz(t, a.*ph))^2);
end
fprintf('Exact (trapz, %d points) curves for %d velocities: %.1f s\n', nint, numel(vbar), toc);
w = 80;
env_sud = movmax(inf_sud, w); env_sin = movmax(inf_sin, w); env_mj = movmax(inf_mj, w);

% split-step points: sudden at 20, 50, 100, 200, 300 m/s
vp = [20 50 100 200 300];
simp = zeros(size(vp));
for j = 1:numel(vp)
    r = shuttle_propagate(c, @(t) c.xstart + vp(j)*t, L/vp(j), 2e-15);
    simp(j) = r.infid;
    print_check(sprintf('sudden sim vs exact at %g m/s', vp(j)), sprintf('%.4e vs %.4e', simp(j), infid_sudden_exact(c, vp(j), L)), 'Fig. 12 table');
end
% smooth-trajectory simulations
vs = [100 300];
sim_s = zeros(numel(vs), 2);
for j = 1:numel(vs)
    T = L/vs(j);
    r1 = shuttle_propagate(c, @(t) xsin2(t, T), T, 2e-15);
    r2 = shuttle_propagate(c, @(t) xmj(t, T),   T, 2e-15);
    sim_s(j,:) = [r1.infid, r2.infid];
    print_check(sprintf('sim 1-F sin^2 ramps at %g m/s', vs(j)), r1.infid, '|1-F| < 1e-10', '%.3e');
    print_check(sprintf('sim 1-F minimum jerk at %g m/s', vs(j)), r2.infid, '|1-F| < 1e-10', '%.3e');
end
% exact checks
for vv = [20 50 100 150 200 250 300]
    print_check(sprintf('sudden exact 1-F at %g m/s', vv), infid_sudden_exact(c, vv, L), 'Fig. 12 table');
end
print_check('sin^2 exact 1-F at 300 m/s (trapz)', inf_sin(end), '~1.3e-11', '%.3e');
print_check('sin^2 upper envelope near 300 m/s (info)', env_sin(end), 'largest value in window, >= exact value', '%.3e');
print_check('min-jerk exact 1-F at 300 m/s (trapz)', inf_mj(end), '~1.5e-12', '%.3e');
print_check('min-jerk upper envelope near 300 m/s (info)', env_mj(end), 'largest value in window, >= exact value', '%.3e');
Ian = minjerk_ft(c.w0*L/300);
print_check('min-jerk exact 1-F at 300 m/s (closed form)', -expm1(-pref*(300*abs(Ian))^2), 'same as trapz', '%.3e');

fig = figure('Visible', fig_visible());
ylo = 1e-22;
patch([10 300 300 10], [ylo ylo 1e-10 1e-10], [0.88 0.88 0.88], 'EdgeColor', 'none'); hold on;
semilogy(vbar, inf_sud, '-', 'Color', [1 0.7 0.7], 'LineWidth', 0.5);
h1 = semilogy(vbar, env_sud, 'r-', 'LineWidth', 1.5);
h2 = semilogy(vbar, env_sin, 'b-', 'LineWidth', 1.5);
h3 = semilogy(vbar, env_mj,  'g-', 'LineWidth', 1.5);
h4 = semilogy(vp, simp, 'ko', 'MarkerSize', 8, 'LineWidth', 1.5);
hold off; set(gca, 'YScale', 'log'); grid on; box on;
ylim([ylo 1e-3]); xlim([10 300]); set(gca, 'YTick', 10.^(-22:2:-4));
text(20, 1e-12, 'below solver precision');
xlabel('mean velocity  v = L/T (m/s)'); ylabel('1 - F (upper envelope)');
legend([h1 h2 h3 h4], {'sudden (envelope; thin: exact curve)', 'sin^2 ramps (\tau = T/5)', 'minimum jerk', 'split-step, sudden'}, 'Location', 'southeast');
title('Trajectory shaping at equal mean velocity, L = 60 nm');
save_fig(fig, fullfile(outdir, 'fig14_trajectory_shaping.png'));
save_csv(fullfile(outdir, 'fig14_trajectory_shaping.csv'), ...
    {'vbar_mps','infid_sudden','infid_sin2','infid_minjerk','env_sudden','env_sin2','env_minjerk'}, ...
    [vbar, inf_sud, inf_sin, inf_mj, env_sud, env_sin, env_mj]);
save_csv(fullfile(outdir, 'fig14_simulation_points.csv'), {'v_mps','trajectory','infid_sim'}, ...
    [vp', zeros(numel(vp),1), simp'; vs', ones(numel(vs),1), sim_s(:,1); vs', 2*ones(numel(vs),1), sim_s(:,2)]);
fprintf('  (fig14_simulation_points.csv: trajectory 0 = sudden, 1 = sin^2 ramps, 2 = minimum jerk)\n');

fprintf('Program 3 done.\n');
diary off;
