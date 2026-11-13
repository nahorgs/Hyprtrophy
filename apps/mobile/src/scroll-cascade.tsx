import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, View, type ScrollViewProps, type StyleProp, type ViewStyle, type ViewInstance } from 'react-native';
import { useReducedMotion } from './motion';
import { cascadeRange } from './scroll-cascade-model';

type Surface = { scroll: Animated.Value; viewport: number; content: React.RefObject<ViewInstance | null>; revision: number };
const SurfaceContext = createContext<Surface | null>(null);

export function Cascade({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const surface = useContext(SurfaceContext);
  const reduced = useReducedMotion();
  const element = useRef<ViewInstance>(null);
  const [frame, setFrame] = useState({ top: 0, height: 0 });
  const measure = useCallback(() => {
    if (!surface?.content.current || !element.current) return;
    element.current.measureLayout(surface.content.current, (_x, top, _width, height) => {
      setFrame(previous => previous.top === top && previous.height === height ? previous : { top, height });
    }, () => setFrame({ top: 0, height: 0 }));
  }, [surface?.content]);
  useEffect(measure, [measure, surface?.revision, surface?.viewport]);
  const range = surface ? cascadeRange(frame.top, frame.height, surface.viewport, reduced) : undefined;
  return <Animated.View ref={element} collapsable={false} onLayout={measure} style={[style,
    range && surface ? { transform: [{ translateY: surface.scroll.interpolate({ ...range, extrapolate: 'clamp' }) }] } : null]}>
    {children}
  </Animated.View>;
}

export function CascadeScrollView({ children, contentContainerStyle, ...props }: ScrollViewProps) {
  const scroll = useRef(new Animated.Value(0)).current;
  const content = useRef<ViewInstance>(null);
  const [viewport, setViewport] = useState(0);
  const [revision, setRevision] = useState(0);
  const surface = useMemo(() => ({ scroll, content, viewport, revision }), [scroll, viewport, revision]);
  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }],
    { useNativeDriver: Platform.OS !== 'web' }), [scroll]);
  return <SurfaceContext.Provider value={surface}>
    <Animated.ScrollView {...props} onLayout={event => setViewport(event.nativeEvent.layout.height)}
      onScroll={onScroll} scrollEventThrottle={16}>
      <View ref={content} collapsable={false} style={contentContainerStyle} onLayout={() => setRevision(previous => previous + 1)}>
        {Children.map(children, child => isValidElement(child) ? <Cascade>{child}</Cascade> : child)}
      </View>
    </Animated.ScrollView>
  </SurfaceContext.Provider>;
}
