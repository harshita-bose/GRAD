%PROG1_MOVING_POTENTIAL  Program 1: moving harmonic potential (Figures 1-4).
%   V(x,t) = 1/2 m* w0^2 [x - x0(t)]^2,  x0(t) = -30 nm + v t,  v = 100 m/s,  T = 600 ps.
clear; close all;
outdir = setup_output();
logf = fullfile(outdir, 'prog1_log.txt'); if exist(logf, 'file'), delete(logf); end
diary(logf); diary on;
fprintf('==== Program 1: moving harmonic potential ====\n');

c = phys_constants();
v = 100;                 % m/s
T = c.L/v;               % 600 ps
% Sampling of the trajectory. The potential is only evaluated (no propagation),
% so 0.1 ps sampling is used: the round-off in the finite-difference velocity
% scales as eps*|x0|/dt, i.e. ~1e-11 m/s here but ~1e-9 m/s at dt = 1 fs.
dt = 0.1e-12;
Nt = ceil(T/dt); dt = T/Nt;
t  = (0:Nt)'*dt;
x0 = c.xstart + v*t;
Vfun = @(x, xc) 0.5*c.m*c.w0^2*(x - xc).^2/c.meV;   % meV

% ---------- checks ----------
f0 = c.w0/(2*pi);
print_check('f0 = w0/2pi (THz)', f0/1e12, '0.4836 THz');
print_check('oscillation period 2pi/w0 (ps)', 2*pi/c.w0*1e12, '2.068 ps');
print_check('l0 (nm)', c.l0*1e9, '14.16 nm');
print_check('E0 = hbar w0/2 (meV)', 0.5*c.hw0/c.meV, '1.0000 meV', '%.4f');
print_check('V at 30 nm from dot centre (meV)', Vfun(30e-9, 0), '4.488 meV');

% ---------- Fig 1: V(x,t) at five times ----------
xp = linspace(-60e-9, 60e-9, 601)';
tf = [0, T/4, T/2, 3*T/4, T];
fig = figure('Visible', fig_visible());
hold on; Vp = zeros(numel(xp), numel(tf)); lab = cell(1, numel(tf));
for j = 1:numel(tf)
    Vp(:,j) = Vfun(xp, c.xstart + v*tf(j));
    plot(xp*1e9, Vp(:,j), 'LineWidth', 1.5);
    lab{j} = sprintf('t = %g ps', tf(j)*1e12);
end
hold off; grid on; box on;
xlabel('x (nm)'); ylabel('V(x,t) (meV)'); ylim([0 20]); xlim([-60 60]);
legend(lab, 'Location', 'north');
title('Moving harmonic potential, v = 100 m/s');
save_fig(fig, fullfile(outdir, 'fig01_potential_snapshots.png'));
save_csv(fullfile(outdir, 'fig01_potential_snapshots.csv'), ...
    [{'x_nm'}, cellfun(@(s) ['V_meV_' strrep(strrep(s,'t = ',''),' ','')], lab, 'UniformOutput', false)], ...
    [xp*1e9, Vp]);

% ---------- Fig 2: space-time map of V ----------
ts = t(1:20:end);                      % every 2 ps
xs = linspace(-60e-9, 60e-9, 241)';
Vmap = Vfun(xs, (c.xstart + v*ts)');   % rows x, columns t
fig = figure('Visible', fig_visible());
imagesc(ts*1e12, xs*1e9, Vmap); axis xy;
caxis([0 10]); cb = colorbar; ylabel(cb, 'V (meV), colour capped at 10 meV');
hold on; plot(t*1e12, x0*1e9, 'w-', 'LineWidth', 1.5); hold off;
xlabel('t (ps)'); ylabel('x (nm)');
title('V(x,t) with dot centre x_0(t)');
save_fig(fig, fullfile(outdir, 'fig02_potential_spacetime.png'));
[TT, XX] = meshgrid(ts*1e12, xs*1e9);
save_csv(fullfile(outdir, 'fig02_potential_spacetime.csv'), {'t_ps','x_nm','V_meV'}, ...
    [TT(:), XX(:), Vmap(:)]);

% ---------- Fig 3: x0(t) ----------
fig = figure('Visible', fig_visible());
plot(t*1e12, x0*1e9, 'LineWidth', 1.5); grid on;
xlabel('t (ps)'); ylabel('x_0(t) (nm)'); title('Dot centre trajectory');
save_fig(fig, fullfile(outdir, 'fig03_dot_trajectory.png'));
save_csv(fullfile(outdir, 'fig03_dot_trajectory.csv'), {'t_ps','x0_nm'}, [t*1e12, x0*1e9]);

% ---------- Fig 4: numerical velocity ----------
vnum = gradient(x0, t);
fig = figure('Visible', fig_visible());
plot(t*1e12, vnum - v, 'LineWidth', 1); grid on;
xlabel('t (ps)'); ylabel('v_{num} - 100 (m/s)');
title('Numerical velocity minus 100 m/s (round-off only)');
save_fig(fig, fullfile(outdir, 'fig04_numerical_velocity.png'));
save_csv(fullfile(outdir, 'fig04_numerical_velocity.csv'), {'t_ps','v_num_mps','v_num_minus_100_mps'}, ...
    [t*1e12, vnum, vnum - v]);
print_check('max |v_num - 100| (m/s)', max(abs(vnum - v)), '~1e-10 m/s or smaller');

fprintf('Program 1 done.\n');
diary off;
