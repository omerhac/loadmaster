import React, {act} from 'react';
import {Text, TextInput, TouchableOpacity} from 'react-native';
import {Host, Portal} from 'react-native-portalize';
import {create, ReactTestRenderer} from 'react-test-renderer';
import PlanningPresets from '../../../src/components/MissionSettings/PlanningPresets';
import {
  listPlanningPresets,
  PlanningPreset,
  savePlanningPreset,
} from '../../../src/services/db/operations/PlanningPresetOperations';

jest.mock('react-native', () => ({
  ScrollView: 'ScrollView',
  StyleSheet: {create: (styles: unknown) => styles},
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  View: 'View',
}));
jest.mock(
  '../../../src/services/db/operations/PlanningPresetOperations',
  () => ({
    listPlanningPresets: jest.fn(),
    savePlanningPreset: jest.fn(),
  }),
);

const listPresets = jest.mocked(listPlanningPresets);

describe('PlanningPresets', () => {
  let renderer: ReactTestRenderer | undefined;

  beforeAll(() => {
    Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  });

  afterAll(() => {
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  });

  afterEach(() => {
    act(() => renderer?.unmount());
    renderer = undefined;
    jest.resetAllMocks();
  });

  it.each([
    ['configuration', 'Configuration'],
    ['etc', 'ETC'],
  ] as const)(
    'opens the %s portal immediately, and shows the empty result when loaded',
    async (kind, label) => {
      let finishLoading: (presets: PlanningPreset[]) => void = () => {};
      listPresets.mockReturnValue(
        new Promise(resolve => {
          finishLoading = resolve;
        }),
      );

      await act(async () => {
        renderer = create(
          <Host>
            <PlanningPresets
              kind={kind}
              label={label}
              weight={100}
              index={1}
              onApply={jest.fn()}
            />
          </Host>,
        );
      });
      const root = renderer!.root;
      expect(root.findAllByType(Portal)).toHaveLength(0);
      const trigger = root.findByType(TouchableOpacity);
      expect(trigger.props.accessibilityLabel).toBe(`${label} presets`);

      await act(async () => {
        trigger.props.onPress();
      });

      expect(listPresets).toHaveBeenCalledWith(kind);
      expect(root.findAllByType(Portal)).toHaveLength(1);
      expect(
        root.findAllByType(Text).map(text => text.props.children),
      ).toContain('Loading presets…');

      await act(async () => {
        finishLoading([]);
      });
      expect(
        root.findAllByType(Text).map(text => text.props.children),
      ).toContain('No saved presets');

      act(() => {
        root
          .findByProps({accessibilityLabel: 'Dismiss presets'})
          .props.onPress();
      });
      expect(root.findAllByType(Portal)).toHaveLength(0);
    },
  );

  it('saves the latest native text and displayed index, then remounts an empty name field', async () => {
    listPresets.mockResolvedValue([]);
    await act(async () => {
      renderer = create(
        <Host>
          <PlanningPresets
            kind="etc"
            label="ETC"
            weight={637}
            index={0.5997991999999991}
            onApply={jest.fn()}
          />
        </Host>,
      );
    });
    const root = renderer!.root;
    await act(async () => {
      root.findByType(TouchableOpacity).props.onPress();
    });
    const input = root.findByType(TextInput);
    const findSaveButton = () =>
      root
        .findAllByType(TouchableOpacity)
        .find(button =>
          button
            .findAllByType(Text)
            .some(
              text => text.props.children === 'Save current weight and index',
            ),
        )!;

    expect(input.props.value).toBeUndefined();
    act(() => {
      input.props.onChangeText('Etc On');
    });
    expect(findSaveButton().props.disabled).toBe(false);
    act(() => {
      input.props.onChangeText('');
    });
    expect(findSaveButton().props.disabled).toBe(true);
    act(() => {
      input.props.onChangeText('Etc On');
    });
    await act(async () => {
      input.props.onChangeText('Etc One');
      findSaveButton().props.onPress();
    });

    expect(savePlanningPreset).toHaveBeenCalledWith('etc', {
      name: 'Etc One',
      weight: 637,
      index: 0.6,
    });
    const clearedInput = root.findByType(TextInput);
    expect(clearedInput).not.toBe(input);
    expect(clearedInput.props.defaultValue).toBe('');
    expect(findSaveButton().props.disabled).toBe(true);
  });
});
