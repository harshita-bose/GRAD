function c = phys_constants()
%PHYS_CONSTANTS  Constants, dot parameters and the spatial grid (Spec section 0).
c.hbar = 1.054571817e-34;     % J s
c.m0   = 9.1093837e-31;       % kg
c.e    = 1.602176634e-19;     % C
c.m    = 0.19*c.m0;           % effective mass m*
c.hw0  = 2e-3*c.e;            % hbar*omega0 = 2 meV  (J)
c.w0   = c.hw0/c.hbar;        % omega0 (rad/s)
c.l0   = sqrt(c.hbar/(c.m*c.w0));
c.meV  = 1e-3*c.e;            % 1 meV in J

% Periodic grid: x from -120 nm to +120 nm, N = 512 points
c.N  = 512;
x    = linspace(-120e-9, 120e-9, c.N+1); x(end) = [];
c.x  = x(:);
c.dx = c.x(2) - c.x(1);
c.k  = 2*pi*[0:c.N/2-1, -c.N/2:-1]'/(c.N*c.dx);

% Transport
c.xstart = -30e-9;
c.L      = 60e-9;
end
