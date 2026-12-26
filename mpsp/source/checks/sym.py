from sympy import *
t,w,x=symbols('t w x',positive=True)
def ode(sol,L,x0,v0=None):
    r=[simplify(L(sol)),simplify(sol.subs(t,0)-x0)]
    if v0 is not None:r.append(simplify(diff(sol,t).subs(t,0)-v0))
    print(r)
D=lambda f,n=1:diff(f,t,n)
ode(exp(-t)-exp(-2*t),lambda y:D(y)+2*y-exp(-t),0)
ode(2*cos(3*t)+sin(3*t),lambda y:D(y,2)+9*y,2,3)
ode(exp(-2*t)*(cos(3*t)+Rational(2,3)*sin(3*t)),lambda y:D(y,2)+4*D(y)+13*y,1,0)
ode((1+3*t)*exp(-3*t),lambda y:D(y,2)+6*D(y)+9*y,1,0)
ode((cos(w*t)-cos(2*t))/(4-w**2),lambda y:D(y,2)+4*y-cos(w*t),0,0)
ode(t*sin(2*t)/4,lambda y:D(y,2)+4*y-cos(2*t),0,0)
E,B,q,m=symbols('E B q m',positive=True);W=q*B/m
X=E/B*(t-sin(W*t)/W);Y=E/B/W*(1-cos(W*t))
print(simplify(m*D(X,2)-q*D(Y)*B),simplify(m*D(Y,2)-q*(E-D(X)*B)))
print(Matrix([[2,1],[1,2]])**5, N(2*integrate(sin(pi*x)**2,(x,Rational(1,3),Rational(2,3)))), integrate(sin(x)**2/x**2,(x,-oo,oo)))
# doublet and telephoto by matrices
S=lambda n1,n2,R:Matrix([[1,0],[-(n2-n1)/(n2*R),n1/n2]])
M=S(1.62,1,-1633.7)*S(1.5168,1.62,-89.514)*S(1,1.5168,89.514);print('doublet f',-1/M[1,0])
L=lambda f:Matrix([[1,0],[-1/f,1]]);P=lambda d:Matrix([[1,d],[0,1]])
M=L(-50.)*P(70)*L(100.);print('tele f,bfd',-1/M[1,0],-M[0,0]/M[1,0]); print('expander',L(100.)*P(120)*L(20.))
