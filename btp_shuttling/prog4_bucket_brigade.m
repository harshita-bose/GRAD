%PROG4_BUCKET_BRIGADE  Program 4: bucket-brigade double dot, Buonacorsi et al. 2020 (Figs 15-16).
clear; close all;
outdir = setup_output();
logf = fullfile(outdir, 'prog4_log.txt'); if exist(logf, 'file'), delete(logf); end
diary(logf); diary on;
fprintf('==== Program 4: bucket-brigade double dot ====\n');
c = phys_constants();
hbar_ueV = c.hbar/(c.e*1e-6);           % hbar in ueV*s
epgrid = linspace(-600, 600, 20001)';   % ueV
Tr = 30e-12;                            % smoothing ramp length (s)
dt = 2e-15;

% =================== Fig 15 ===================
tc = 25; E = 1000;                      % ueV
xis = [0.2 0.1 0.05 0.035 0.02 0.01];
T_exp  = [65.6 131.3 262.6 375.1 656.5 1313.0];
fs_exp = [7.96e-2 3.54e-2 4.38e-3 1.73e-3 2.29e-4 1.93e-4];
fm_exp = [4.71e-4 9.15e-5 1.21e-4 3.64e-6 3.78e-6 8.71e-7];
S  = bb_adiabatic_S(epgrid, tc, E, hbar_ueV);
I1 = cumtrapz(epgrid, S);               % xi * t(eps)
Tsud = zeros(size(xis)); fsud = Tsud; fsm = Tsud;
for j = 1:numel(xis)
    tgrid = I1/xis(j);
    T0 = tgrid(end);
    pp = spline(tgrid, epgrid);
    Tsud(j) = T0;
    tic;
    fsud(j) = bb_propagate(@(t) ppval(pp, t), T0, dt, tc, E, hbar_ueV, -600, 600);
    fsm(j)  = bb_propagate(@(t) ppval(pp, bb_smooth_clock(t, T0, Tr)), T0 + Tr, dt, tc, E, hbar_ueV, -600, 600);
    fprintf('xi = %-5g: T = %7.1f ps, 1-F sudden = %.3e, 1-F smoothed (T = %.1f ps) = %.3e  [%.0f s]\n', ...
        xis(j), T0*1e12, fsud(j), (T0+Tr)*1e12, fsm(j), toc);
    print_check(sprintf('T at xi = %g (ps)', xis(j)), T0*1e12, sprintf('%.1f ps', T_exp(j)), '%.1f');
    print_check(sprintf('1-F sudden ends at xi = %g', xis(j)), fsud(j), sprintf('%.3g', fs_exp(j)), '%.3e');
    print_check(sprintf('1-F smoothed ends at xi = %g', xis(j)), fsm(j), sprintf('%.3g', fm_exp(j)), '%.3e');
end
fig = figure('Visible', fig_visible());
loglog(Tsud*1e12, fsud, 'ro-', 'LineWidth', 1.5, 'MarkerSize', 7); hold on;
loglog((Tsud + Tr)*1e12, fsm, 'bs-', 'LineWidth', 1.5, 'MarkerSize', 7); hold off; grid on;
ylim([1e-7 0.3]); xlim([50 2000]);
for j = 1:numel(xis)
    text(Tsud(j)*1e12*1.05, fsud(j)*1.4, sprintf('\\xi=%g', xis(j)), 'FontSize', 8);
end
xlabel('pulse length T (ps)'); ylabel('1 - F');
legend('sudden ends', 'smoothed ends (sin^2, 30 ps)', 'Location', 'southwest');
title('Constant-adiabaticity detuning pulse, t_c = 25 \mueV, E = 1 meV');
save_fig(fig, fullfile(outdir, 'fig15_bucket_brigade_infidelity.png'));
save_csv(fullfile(outdir, 'fig15_bucket_brigade_infidelity.csv'), ...
    {'xi','T_sudden_ps','infid_sudden','T_smoothed_ps','infid_smoothed'}, ...
    [xis', Tsud'*1e12, fsud', (Tsud'+Tr)*1e12, fsm']);

% =================== Fig 16 ===================
G = 30e-9; xi = 0.005;
tcs = [10 25 50 100];
D = (20:5:300)'*1e-9;
Eorb = 3*pi^2*c.hbar^2./(2*c.m*D.^2);            % J
Eu = Eorb/(c.e*1e-6);                             % ueV
vbb = zeros(numel(D), numel(tcs));
tic;
for i = 1:numel(D)
    for j = 1:numel(tcs)
        Si = bb_adiabatic_S(epgrid, tcs(j), Eu(i), hbar_ueV);
        T  = trapz(epgrid, Si)/xi + Tr;
        vbb(i,j) = (G + D(i))/T;
    end
end
fprintf('Bucket-brigade S integrals: %.0f s\n', toc);
% moving dot, minimum jerk, same E(D) as hbar*w0, distance G + D
Tscan = logspace(log10(0.2e-12), log10(5e-9), 20000)';
vmd = zeros(numel(D), 1); Tmin = vmd;
for i = 1:numel(D)
    w  = Eorb(i)/c.hbar;
    Ld = G + D(i);
    a2 = c.m/(2*c.hbar*w)*(Ld./Tscan).^2.*abs(minjerk_ft(w*Tscan)).^2;
    infid = -expm1(-a2);
    k = find(infid >= 1e-6, 1, 'last');
    if isempty(k), k = 0; end
    Tmin(i) = Tscan(k+1);
    vmd(i)  = Ld/Tmin(i);
end
expD = [20 100 200 300];
expE = [14843 594 148 66];
expv = [7.6 18.8 37.6 76.4 12300; 19.7 48.8 96.3 187.0 1600; 34.3 78.2 127.0 216.9 720; 45.7 83.4 125.3 297.1 490];
fprintf('  D (nm)  E (ueV)   v tc=10   v tc=25   v tc=50   v tc=100   v moving dot   (m/s)\n');
for r = 1:numel(expD)
    i = find(abs(D*1e9 - expD(r)) < 1e-6);
    fprintf('  %5g  %8.0f   %7.1f   %7.1f   %7.1f   %7.1f    %8.0f\n', expD(r), Eu(i), vbb(i,:), vmd(i));
    fprintf('  spec:  %8.0f   %7.1f   %7.1f   %7.1f   %7.1f   ~%8.0f\n', expE(r), expv(r,:));
    print_check(sprintf('E(D = %g nm) (ueV)', expD(r)), Eu(i), sprintf('%g ueV', expE(r)), '%.0f');
    for j = 1:numel(tcs)
        print_check(sprintf('v bucket brigade D = %g nm, tc = %g ueV (m/s)', expD(r), tcs(j)), vbb(i,j), sprintf('%.1f', expv(r,j)), '%.1f');
    end
    print_check(sprintf('v moving dot D = %g nm (m/s)', expD(r)), vmd(i), sprintf('~%g', expv(r,5)), '%.0f');
end
fig = figure('Visible', fig_visible(), 'Position', [100 100 700 750]);
cols = lines(numel(tcs)); hold on; lab = cell(1, numel(tcs)+1);
for j = 1:numel(tcs)
    plot(D*1e9, vbb(:,j), '-', 'Color', cols(j,:), 'LineWidth', 1.5);
    lab{j} = sprintf('bucket brigade, t_c = %g \\mueV', tcs(j));
end
plot(D*1e9, vmd, 'k-', 'LineWidth', 2); lab{end} = 'moving dot (minimum jerk, 1-F < 10^{-6})';
hold off; set(gca, 'YScale', 'log'); grid on; box on;
xlim([20 300]); ylim([5 2e4]);
xlabel('dot length D (nm)'); ylabel('shuttle velocity (m/s)');
legend(lab, 'Location', 'southoutside');
title('Velocity vs dot length (particle-in-a-box orbital gap)');
save_fig(fig, fullfile(outdir, 'fig16_velocity_vs_dot_length.png'));
save_csv(fullfile(outdir, 'fig16_velocity_vs_dot_length.csv'), ...
    {'D_nm','E_ueV','v_bb_tc10','v_bb_tc25','v_bb_tc50','v_bb_tc100','v_moving_dot','Tmin_moving_dot_ps'}, ...
    [D*1e9, Eu, vbb, vmd, Tmin*1e12]);

fprintf('Program 4 done.\n');
diary off;
