import React, {act} from 'react';
import {Animated} from 'react-native';
import {create, ReactTestRenderer} from 'react-test-renderer';
import StageItem from '../../../src/components/Stage/StageItem';
import {CargoItem} from '../../../src/types';

jest.mock('react-native', () => ({
  Animated: {
    View: 'AnimatedView',
    Value: jest.fn(() => ({flattenOffset: jest.fn()})),
    event: jest.fn(),
  },
  PanResponder: {create: (panHandlers: unknown) => ({panHandlers})},
  StyleSheet: {create: (styles: unknown) => styles},
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
}));

const item: CargoItem = {
  id: '1',
  cargo_type_id: 1,
  name: 'Rectangular cargo',
  length: 108,
  width: 58,
  height: 35,
  weight: 250,
  cog: 54,
  status: 'onStage',
  position: {x: -1, y: -1},
  fs: 0,
  dock: 'CG',
};

describe('StageItem', () => {
  let renderer: ReactTestRenderer | undefined;

  beforeAll(() => {
    Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  });

  afterAll(() => {
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  });

  afterEach(() => {
    act(() => renderer?.unmount());
  });

  it('draws length horizontally and passes the unchanged drag release point to the deck', () => {
    const onDragToDeck = jest.fn();

    act(() => {
      renderer = create(
        <StageItem
          item={item}
          onRemove={jest.fn()}
          onDragToDeck={onDragToDeck}
        />,
      );
    });

    const staged = renderer!.root.findByType(Animated.View);
    expect(staged.props.style).toContainEqual(
      expect.objectContaining({
        width: item.length,
        height: item.width,
      }),
    );
    act(() => {
      staged.props.onPanResponderRelease(
        {nativeEvent: {pageX: 120, pageY: 80}},
        {dx: 0, dy: -100},
      );
    });
    expect(onDragToDeck).toHaveBeenCalledWith(item.id, {x: 120, y: 80});
  });
});
